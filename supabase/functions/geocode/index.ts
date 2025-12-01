// Minimal ambient module declarations so TypeScript in the monorepo doesn't
// complain about Deno/URL imports when editing function files locally.
// These are intentionally loose; runtime behavior is unchanged on the Deno host.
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

interface GeocodeRequest {
  query: string;
  type?: string;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { query, type = 'railway_station' } = await req.json() as GeocodeRequest;

    if (!query) {
      return new Response(
        JSON.stringify({ error: 'Missing required parameter: query' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // Search locations using text search
    const { data: locations, error } = await supabaseClient
      .from('locations')
      .select('*')
      .textSearch('name', query)
      .eq('type', type)
      .limit(10);

    if (error) throw error;

    return new Response(
      JSON.stringify({ locations }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});