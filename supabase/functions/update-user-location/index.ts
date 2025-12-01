// Add light ambient declarations to reduce TypeScript noise in the monorepo
// while preserving runtime behavior when deployed to Supabase's Deno runtime.
declare module 'https://deno.land/std@0.131.0/http/server.ts' {
  export function serve(handler: (req: any) => any): any;
}
declare module 'https://esm.sh/@supabase/supabase-js@2.39.0' {
  export function createClient(url?: string, key?: string): any;
}

import { serve } from 'https://deno.land/std@0.131.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const body = await req.json()
    const { user_id, lat, lng } = body

    if (!user_id || typeof lat !== 'number' || typeof lng !== 'number') {
      return new Response(
        JSON.stringify({ error: 'Missing or invalid parameters: user_id, lat, lng' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const locationPayload = {
      lat,
      lng,
      updated_at: new Date().toISOString(),
    }

    const { data, error } = await supabase
      .from('profiles')
      .update({ location: locationPayload })
      .eq('id', user_id)

    if (error) throw error

    return new Response(JSON.stringify({ data }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
  } catch (err) {
    const msg = err?.message ?? String(err)
    return new Response(JSON.stringify({ error: msg }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
  }
})
