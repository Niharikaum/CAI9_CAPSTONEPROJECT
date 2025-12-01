-- Create locations table for AR navigation with railway station data
create table if not exists public.locations (
    id bigint primary key generated always as identity,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
    name text not null,
    name_en text,
    name_hi text,
    name_ta text,
    lat double precision not null,
    lng double precision not null,
    type text not null,  -- 'railway_station', 'entrance', 'platform', etc.
    osm_id integer,
    osm_type text,
    operator_type text,
    address_full text,
    address_city text,
    source text default 'OSM',
    elevation double precision,
    description text,
    floor_level integer default 1,
    icon text,
    active boolean default true,
    metadata jsonb default '{}'::jsonb
);

-- Add indexes for spatial and text queries
create index if not exists locations_lat_lng_idx on public.locations using btree (lat, lng);
create index if not exists locations_name_idx on public.locations using gin (name gin_trgm_ops);
create index if not exists locations_type_idx on public.locations using btree (type);

-- Add extensions
create extension if not exists pg_trgm; -- For text search
create extension if not exists postgis; -- For spatial functions (if needed later)

-- Create auth tables
create table if not exists public.users (
    id uuid references auth.users on delete cascade primary key,
    email text unique not null,
    full_name text,
    avatar_url text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
    last_sign_in timestamp with time zone,
    preferences jsonb default '{}'::jsonb,
    role text default 'user'::text
);

-- Create user profiles table for additional user data
create table if not exists public.profiles (
    id uuid references public.users(id) on delete cascade primary key,
    username text unique,
    bio text,
    mobile_number text,
    location jsonb default '{}'::jsonb,
    notification_settings jsonb default '{"email": true, "push": true}'::jsonb,
    last_active timestamp with time zone,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS on users and profiles
alter table public.users enable row level security;
alter table public.profiles enable row level security;

-- Create policies for users table
create policy "Users can view their own data."
    on public.users for select
    using (auth.uid() = id);

create policy "Users can update their own data."
    on public.users for update
    using (auth.uid() = id);

-- Create policies for profiles table
create policy "Profiles are viewable by users who created them."
    on public.profiles for select
    using (auth.uid() = id);

create policy "Users can insert their own profile."
    on public.profiles for insert
    with check (auth.uid() = id);

create policy "Users can update own profile."
    on public.profiles for update
    using (auth.uid() = id);

-- Create function to handle user creation
create or replace function public.handle_new_user()
returns trigger as $$
begin
    insert into public.users (id, email, full_name, avatar_url)
    values (new.id, new.email, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'avatar_url');

    insert into public.profiles (id)
    values (new.id);

    return new;
end;
$$ language plpgsql security definer;

-- Create trigger for new user creation
create or replace trigger on_auth_user_created
    after insert on auth.users
    for each row execute function public.handle_new_user();

-- Create function to update last sign in
create or replace function public.handle_user_sign_in()
returns trigger as $$
begin
    update public.users
    set last_sign_in = now()
    where id = new.id;
    return new;
end;
$$ language plpgsql security definer;

-- Create trigger for user sign in
create or replace trigger on_auth_user_sign_in
    after update of last_sign_in_at on auth.users
    for each row execute function public.handle_user_sign_in();

-- Add updated_at trigger
create or replace function public.handle_updated_at()
returns trigger as $$
begin
    new.updated_at = now();
    return new;
end;
$$ language plpgsql;

create trigger set_updated_at
    before update on public.locations
    for each row
    execute function public.handle_updated_at();

-- Enable RLS (Row Level Security)
alter table public.locations enable row level security;

-- Create secure schema for authenticated operations
create schema if not exists auth_railway;

-- Grant usage to authenticated users
grant usage on schema auth_railway to authenticated;
grant all on all tables in schema auth_railway to authenticated;

-- Create policy for authenticated users
create policy "Allow authenticated users to select locations"
    on public.locations
    for select
    to authenticated
    using (true);

-- Import data from hotosm table and convert to locations format
insert into public.locations (
    name,
    name_en,
    name_hi,
    name_ta,
    lat,
    lng,
    type,
    elevation,
    osm_id,
    osm_type,
    operator_type,
    address_city,
    source,
    description
)
select 
    h.name,
    h."name:en",
    cast(h."name:hi" as text),
    h."name:ta",
    cast((h.geometry->>'coordinates')::jsonb->0 as double precision) as lat,
    cast((h.geometry->>'coordinates')::jsonb->1 as double precision) as lng,
    h.railway as type,
    h.ele as elevation,
    h.osm_id,
    h.osm_type,
    cast(h."operator:type" as text) as operator_type,
    h."addr:city",
    h.source,
    'Imported from HOTOSM railway data' as description
from 
    public."hotosm_ind_railways_lines_geojson_rawheaders" h
where 
    h.railway is not null
    and h.geometry is not null
on conflict (osm_id) do update set
    name = excluded.name,
    name_en = excluded.name_en,
    name_hi = excluded.name_hi,
    name_ta = excluded.name_ta,
    lat = excluded.lat,
    lng = excluded.lng,
    type = excluded.type,
    elevation = excluded.elevation,
    operator_type = excluded.operator_type,
    address_city = excluded.address_city,
    source = excluded.source,
    updated_at = now();

-- Create helper function for finding nearby stations
create or replace function auth_railway.find_nearby_stations(
    user_lat double precision,
    user_lon double precision,
    radius_meters double precision default 5000
)
returns table (
    id bigint,
    name text,
    distance double precision,
    lat double precision,
    lng double precision,
    type text,
    address_city text
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
    return query
    select
        l.id,
        l.name,
        (point(user_lon, user_lat) <@> point(l.lng, l.lat)) * 1609.344 as distance,
        l.lat,
        l.lng,
        l.type,
        l.address_city
    from
        public.locations l
    where
        l.active = true
        and l.type like 'railway%'
        and (point(user_lon, user_lat) <@> point(l.lng, l.lat)) * 1609.344 <= radius_meters
    order by
        distance asc;
end;
$$;
    'Bengaluru City',
    'Bengaluru City Junction',
    'बेंगलुरु सिटी',
    'பெங்களூரு நகரம்',
    12.9780,
    77.5733,
    'railway_station',
    921,
    8123456,
    'way',
    'government',
    'Bengaluru',
    'OSM',
    'Main railway station of Bengaluru'
),
(
    'New Delhi',
    'New Delhi Railway Station',
    'नई दिल्ली रेलवे स्टेशन',
    'புது டில்லி ரயில் நிலையம்',
    28.6419,
    77.2197,
    'railway_station',
    216,
    8456789,
    'way',
    'government',
    'New Delhi',
    'OSM',
    'Busiest railway station in India'
),
(
    'Howrah Junction',
    'Howrah Junction',
    'हावड़ा जंक्शन',
    'ஹவுரா சந்திப்பு',
    22.5847,
    88.3425,
    'railway_station',
    12,
    8789123,
    'way',
    'government',
    'Kolkata',
    'OSM',
    'Oldest and largest railway complex in India'
),
(
    'Secunderabad Junction',
    'Secunderabad Junction',
    'सिकंदराबाद जंक्शन',
    'சிக்கந்தராபாத் சந்திப்பு',
    17.4344,
    78.5016,
    'railway_station',
    545,
    9012345,
    'way',
    'government',
    'Hyderabad',
    'OSM',
    'Major railway station serving Hyderabad Metropolitan Area'
),
(
    'Ahmedabad Junction',
    'Ahmedabad Junction',
    'अहमदाबाद जंक्शन',
    'அகமதாபாத் சந்திப்பு',
    23.0225,
    72.5962,
    'railway_station',
    55,
    9345678,
    'way',
    'government',
    'Ahmedabad',
    'OSM',
    'Main railway station of Ahmedabad'
),
(
    'Pune Junction',
    'Pune Junction',
    'पुणे जंक्शन',
    'புனே சந்திப்பு',
    18.5285,
    73.8753,
    'railway_station',
    560,
    9678912,
    'way',
    'government',
    'Pune',
    'OSM',
    'Major railway junction in Maharashtra'
);

-- Add row level security (RLS) policies
alter table public.locations enable row level security;

-- Allow public read access to active locations
create policy "Public read access for active locations"
    on public.locations
    for select
    to anon
    using (active = true);

-- Comment on table and columns for documentation
comment on table public.locations is 'Locations table for AR navigation system';
comment on column public.locations.type is 'Type of location (e.g., point_of_interest, station, emergency_exit)';
comment on column public.locations.floor_level is 'Floor level number, default 1';
comment on column public.locations.metadata is 'Additional properties in JSON format';

import { 
  getLocations, 
  createLocation, 
  updateLocation, 
  deleteLocation,
  getNearbyLocations,
  subscribeToLocations,
  type Location,
  type NewLocation
} from '@/lib/supabase'

useEffect(() => {
  // Subscribe to location updates
  const unsubscribe = subscribeToLocations(({ new: location, eventType }) => {
    switch (eventType) {
      case 'INSERT':
        // Add new location to your state
        break
      case 'UPDATE':
        // Update existing location in your state
        break
      case 'DELETE':
        // Remove location from your state
        break
    }
  })

  // Cleanup on unmount
  return () => {
    unsubscribe()
  }
}, [])

const fetchNearbyLocations = async (position: GeolocationPosition) => {
  const { latitude, longitude } = position.coords
  const locations = await getNearbyLocations(latitude, longitude, 1000) // 1km radius
  // Update your state with the nearby locations
}

import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from '@/lib/auth';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import LoginPage from '@/pages/Login';
import SignupPage from '@/pages/Signup';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/auth/login" element={<LoginPage />} />
          <Route path="/auth/signup" element={<SignupPage />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <YourMainApp />
              </ProtectedRoute>
            }
          />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}