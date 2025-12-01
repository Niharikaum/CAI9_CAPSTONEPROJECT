# Supabase Edge Functions

This directory contains Edge Functions for the AR Navigation application. These functions provide serverless compute capabilities that work seamlessly with Supabase.

## Functions Overview

### 1. nearby-stations
Finds railway stations near a given location using spatial queries.

**Input:**
```typescript
{
  lat: number;    // Latitude
  lng: number;    // Longitude
  radius?: number; // Search radius in meters (default: 1000)
  type?: string;  // Location type (default: 'railway_station')
}
```

**Output:**
```typescript
{
  locations: Array<{
    id: number;
    name: string;
    lat: number;
    lng: number;
    type: string;
    distance: number;
    address_city?: string;
  }>
}
```

### 2. geocode
Searches for locations by name using text search capabilities.

**Input:**
```typescript
{
  query: string;  // Search query
  type?: string;  // Location type filter (default: 'railway_station')
}
```

**Output:**
```typescript
{
  locations: Array<{
    id: number;
    name: string;
    lat: number;
    lng: number;
    type: string;
    address_city?: string;
  }>
}
```

## Setup Instructions

1. Install Supabase CLI:
```bash
npm install -g supabase
```

2. Link your project:
```bash
supabase link --project-ref your-project-ref
```

3. Deploy the functions:
```bash
supabase functions deploy nearby-stations
supabase functions deploy geocode
```

4. Set environment variables:
```bash
supabase secrets set SUPABASE_URL=your-project-url
supabase secrets set SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

## Local Development

1. Start the Supabase CLI:
```bash
supabase start
```

2. Serve functions locally:
```bash
supabase functions serve
```

3. Test the functions:
```bash
curl -i --location --request POST 'http://localhost:54321/functions/v1/nearby-stations' \
  --header 'Authorization: Bearer your-anon-key' \
  --header 'Content-Type: application/json' \
  --data '{"lat": 12.9716, "lng": 77.5946}'
```

## Security Considerations

- Functions use Row Level Security (RLS) policies defined in the database
- Authentication is required for all function calls
- Service role key is used only within edge functions
- CORS is properly configured for your domains

## Client Usage

```typescript
import { fetchNearbyStations, searchLocations } from '@/lib/locations';

// Find nearby stations
const stations = await fetchNearbyStations(12.9716, 77.5946, 1000);

// Search for stations by name
const results = await searchLocations('Bangalore');
```