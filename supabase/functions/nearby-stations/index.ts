// Minimal ambient declarations so local TypeScript doesn't fail on Deno URL imports.
declare module 'https://deno.land/std@0.131.0/http/server.ts' {
  export function serve(handler: (req: any) => any): any;
}
declare module 'https://esm.sh/@supabase/supabase-js@2.39.0' {
  export function createClient(url?: string, key?: string): any;
}

import { serve } from 'https://deno.land/std@0.131.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface LocationQuery {
  lat: number;
  lng: number;
  radius?: number;
  type?: string;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { lat, lng, radius = 1000, type = 'railway_station' } = await req.json() as LocationQuery;

    // Validate inputs
    if (!lat || !lng) {
      return new Response(
        JSON.stringify({ error: 'Missing required parameters: lat and lng' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // Call the nearby stations function we created in the migration
    const { data: locations, error } = await supabaseClient
      .rpc('find_nearby_stations', {
        user_lat: lat,
        user_lon: lng,
        radius_meters: radius,
      });

    if (error) throw error;

    return new Response(
      JSON.stringify({ locations }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});