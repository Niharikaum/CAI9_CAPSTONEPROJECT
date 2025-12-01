import { supabase } from './supabase';
import type { Database } from '@/types/supabase';

export interface Location {
  id: number;
  name: string;
  lat: number;
  lng: number;
  type: string;
  distance?: number;
  address_city?: string;
}

interface NearbyStationsResponse {
  locations: Location[];
}

interface GeocodeResponse {
  locations: Location[];
}

/**
 * Fetch nearby stations using the edge function
 */
export async function fetchNearbyStations(
  lat: number,
  lng: number,
  radius: number = 1000
): Promise<Location[]> {
  try {
    const localApi = (import.meta as any).env?.VITE_LOCAL_API_URL as string | undefined;
    if (localApi) {
      const r = await fetch(`${localApi.replace(/\/$/, '')}/nearby-stations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lat, lng, radius })
      });
      if (!r.ok) throw new Error(await r.text());
      const json = await r.json();
      return json.locations || [];
    }

    const { data, error } = await supabase.functions.invoke<NearbyStationsResponse>(
      'nearby-stations',
      {
        body: { lat, lng, radius }
      }
    );

    if (error) throw error;
    return data?.locations || [];
  } catch (error) {
    console.error('Error fetching nearby stations:', error);
    throw error;
  }
}

/**
 * Search for locations by name using the geocode edge function
 */
export async function searchLocations(
  query: string,
  type: string = 'railway_station'
): Promise<Location[]> {
  try {
    const localApi = (import.meta as any).env?.VITE_LOCAL_API_URL as string | undefined;
    if (localApi) {
      const r = await fetch(`${localApi.replace(/\/$/, '')}/geocode`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, type })
      });
      if (!r.ok) throw new Error(await r.text());
      const json = await r.json();
      return json.locations || [];
    }

    const { data, error } = await supabase.functions.invoke<GeocodeResponse>(
      'geocode',
      {
        body: { query, type }
      }
    );

    if (error) throw error;
    return data?.locations || [];
  } catch (error) {
    console.error('Error searching locations:', error);
    throw error;
  }
}

/**
 * Subscribe to real-time location updates
 */
export function subscribeToLocationUpdates(
  callback: (location: Location) => void
): () => void {
  const subscription = supabase
    .channel('locations')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'locations'
      },
      (payload) => {
        callback(payload.new as Location);
      }
    )
    .subscribe();

  // Return unsubscribe function
  return () => {
    subscription.unsubscribe();
  };
}

/**
 * Update user's last known location
 */
export async function updateUserLocation(
  userId: string,
  lat: number,
  lng: number
): Promise<void> {
  try {
    const localApi = (import.meta as any).env?.VITE_LOCAL_API_URL as string | undefined;
    if (localApi) {
      const r = await fetch(`${localApi.replace(/\/$/, '')}/update-user-location`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId, lat, lng })
      });
      if (!r.ok) throw new Error(await r.text());
      return;
    }
    // `profiles.location` is a JSONB column (see migration). Use the generated
    // Database types to cast the update payload to the correct Update type.
    const payload: Database['public']['Tables']['profiles']['Update'] = {
      location: { lat, lng, updated_at: new Date().toISOString() }
    };

    const { error } = await supabase
      .from('profiles')
      .update(payload)
      .eq('id', userId);

    if (error) throw error;
  } catch (error) {
    console.error('Error updating user location:', error);
    throw error;
  }
}