// Supabase Edge Function: openai-search
// Expects OPENAI_API_KEY to be set as a secret for this function.

import { serve } from 'std/server';

type ReqBody = {
  query: string;
  lat?: number;
  lng?: number;
  limit?: number;
  context?: any;
};

const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');
const OPENAI_MODEL = (Deno.env.get('OPENAI_MODEL') || 'gpt-4o-mini') as string;

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST,OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type'
      }
    });
  }

  if (!OPENAI_API_KEY) {
    return new Response(JSON.stringify({ error: 'OpenAI API key not configured' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }

  let body: ReqBody | null = null;
  try {
    body = await req.json();
  } catch (err) {
    return new Response(JSON.stringify({ error: 'Invalid JSON' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
  }

  const { query, lat, lng, limit = 5, context } = body as ReqBody;
  if (!query || typeof query !== 'string') {
    return new Response(JSON.stringify({ error: 'Missing query' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
  }

  // Build a simple prompt for OpenAI to search/enrich nearby stations.
  const systemPrompt = `You are an assistant that enriches search queries for public transit stations. When provided with a user's query and optional location (lat,lng), return a JSON array of up to ${limit} suggestions. Each suggestion should include: id, name, snippet, score, and optional routing_instructions. Respond with raw JSON only.`;

  const userPrompt = `Query: "${query}"\nLocation: ${lat ?? 'unknown'},${lng ?? 'unknown'}\nContext: ${JSON.stringify(context ?? {})}`;

  try {
    const openaiResp = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model: OPENAI_MODEL,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        max_tokens: 500,
        temperature: 0.2,
        n: 1
      })
    });

    if (!openaiResp.ok) {
      const text = await openaiResp.text();
      console.error('OpenAI error', openaiResp.status, text);
      return new Response(JSON.stringify({ error: 'OpenAI API error', details: text }), { status: 502, headers: { 'Content-Type': 'application/json' } });
    }

    const data = await openaiResp.json();
    // The assistant is instructed to return raw JSON; try to parse assistant content as JSON.
    const assistant = data?.choices?.[0]?.message?.content ?? data?.choices?.[0]?.text ?? '';
    let parsed = null;
    try {
      parsed = JSON.parse(assistant);
    } catch (err) {
      // If parsing fails, return the raw content under `raw_text` for client to gracefully handle.
      parsed = { raw_text: assistant };
    }

    return new Response(JSON.stringify({ ok: true, result: parsed }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      }
    });
  } catch (err) {
    console.error('OpenAI request failed', err);
    return new Response(JSON.stringify({ error: 'OpenAI request failed' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
});
