import { supabase } from './supabase';

type OpenAISearchRequest = {
  query: string;
  lat?: number;
  lng?: number;
  limit?: number;
  context?: any;
};

export async function openaiSearch(req: OpenAISearchRequest) {
  try {
    // Prefer a local API server when configured (no Docker/Deno required).
    const localApi = (import.meta as any).env?.VITE_LOCAL_API_URL as string | undefined;
    if (localApi) {
      const r = await fetch(`${localApi.replace(/\/$/, '')}/openai-search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });
      if (!r.ok) {
        const txt = await r.text();
        throw new Error(`Local API error: ${txt}`);
      }
      return await r.json();
    }

    const res = await supabase.functions.invoke('openai-search', {
      body: JSON.stringify(req),
    });

    if (res.error) throw res.error;

    return res.data;
  } catch (err) {
    console.error('openaiSearch failed', err);
    return { error: String(err) };
  }
}
