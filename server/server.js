#!/usr/bin/env node
import express from 'express';
import cors from 'cors';

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 8787;

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const OPENAI_KEY = process.env.SERVER_OPENAI_KEY;
const OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';

app.post('/openai-search', async (req, res) => {
  if (!OPENAI_KEY) return res.status(500).json({ error: 'OPENAI key not configured on server (SERVER_OPENAI_KEY).' });
  const { query, lat, lng, limit = 5, context } = req.body || {};
  if (!query) return res.status(400).json({ error: 'Missing query' });

  const systemPrompt = `You are an assistant that enriches search queries for public transit stations. Return a JSON array (max ${limit}) of suggestions with id, name, snippet, score, and optional routing_instructions.`;
  const userPrompt = `Query: "${query}"\nLocation: ${lat ?? 'unknown'},${lng ?? 'unknown'}\nContext: ${JSON.stringify(context ?? {})}`;

  try {
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENAI_KEY}`
      },
      body: JSON.stringify({ model: OPENAI_MODEL, messages: [ { role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt } ], max_tokens: 500, temperature: 0.2 })
    });
    if (!r.ok) {
      const txt = await r.text();
      return res.status(502).json({ error: 'OpenAI error', details: txt });
    }
    const data = await r.json();
    const assistant = data?.choices?.[0]?.message?.content ?? data?.choices?.[0]?.text ?? '';
    let parsed;
    try { parsed = JSON.parse(assistant); } catch (e) { parsed = { raw_text: assistant }; }
    return res.json({ ok: true, result: parsed });
  } catch (err) {
    console.error('openai-search failed', err);
    return res.status(500).json({ error: 'openai request failed' });
  }
});

app.post('/nearby-stations', async (req, res) => {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) return res.status(500).json({ error: 'Supabase URL or service role key not configured on server.' });
  const { lat, lng, radius = 1000 } = req.body || {};
  if (typeof lat !== 'number' || typeof lng !== 'number') return res.status(400).json({ error: 'Invalid lat/lng' });

  try {
    const rpcUrl = `${SUPABASE_URL.replace(/\/$/, '')}/rpc/find_nearby_stations`;
    const r = await fetch(rpcUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': SUPABASE_SERVICE_ROLE_KEY,
        'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`
      },
      body: JSON.stringify({ user_lat: lat, user_lon: lng, radius_meters: radius })
    });
    if (!r.ok) {
      const txt = await r.text();
      return res.status(502).json({ error: 'Supabase RPC error', details: txt });
    }
    const data = await r.json();
    return res.json({ locations: data });
  } catch (err) {
    console.error('nearby-stations failed', err);
    return res.status(500).json({ error: 'nearby stations request failed' });
  }
});

app.post('/geocode', async (req, res) => {
  const { query, type = 'railway_station' } = req.body || {};
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) return res.status(500).json({ error: 'Supabase URL or service role key not configured on server.' });
  if (!query) return res.status(400).json({ error: 'Missing query' });

  try {
    const rpcUrl = `${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/locations?select=*`;
    // Use PostgREST text search via filter (depends on DB setup). We'll call the RPC via SQL function if available.
    // For simplicity, use PostgREST full-text search endpoint if enabled.
    const r = await fetch(`${SUPABASE_URL.replace(/\/$/, '')}/rpc/text_search_locations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': SUPABASE_SERVICE_ROLE_KEY,
        'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`
      },
      body: JSON.stringify({ q: query, type })
    });

    if (!r.ok) {
      const txt = await r.text();
      return res.status(502).json({ error: 'Supabase search error', details: txt });
    }
    const data = await r.json();
    return res.json({ locations: data });
  } catch (err) {
    console.error('geocode failed', err);
    return res.status(500).json({ error: 'geocode request failed' });
  }
});

app.post('/update-user-location', async (req, res) => {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) return res.status(500).json({ error: 'Supabase URL or service role key not configured on server.' });
  const { user_id, lat, lng } = req.body || {};
  if (!user_id || typeof lat !== 'number' || typeof lng !== 'number') return res.status(400).json({ error: 'Missing or invalid parameters: user_id, lat, lng' });

  try {
    const r = await fetch(`${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/profiles?id=eq.${encodeURIComponent(user_id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'apikey': SUPABASE_SERVICE_ROLE_KEY,
        'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`
      },
      body: JSON.stringify({ location: { lat, lng, updated_at: new Date().toISOString() } })
    });
    if (!r.ok) {
      const txt = await r.text();
      return res.status(502).json({ error: 'Supabase update error', details: txt });
    }
    const data = await r.json();
    return res.json({ data });
  } catch (err) {
    console.error('update-user-location failed', err);
    return res.status(500).json({ error: 'update-user-location request failed' });
  }
});

app.listen(PORT, () => {
  console.log(`Local API server listening on http://localhost:${PORT}`);
});

// Optional: send welcome email using SendGrid if SENDGRID_API_KEY is provided
app.post('/send-welcome-email', async (req, res) => {
  const { to, subject, html, text } = req.body || {};
  const SENDGRID_API_KEY = process.env.SENDGRID_API_KEY;
  if (!SENDGRID_API_KEY) return res.status(500).json({ error: 'SENDGRID_API_KEY not configured' });
  if (!to) return res.status(400).json({ error: 'Missing `to` address' });

  try {
    const payload = {
      personalizations: [{ to: [{ email: to }] }],
      from: { email: process.env.SENDGRID_FROM || 'no-reply@example.com' },
      subject: subject || 'Welcome',
      content: [
        { type: 'text/plain', value: text || '' },
        { type: 'text/html', value: html || '' }
      ]
    };
    const r = await fetch('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${SENDGRID_API_KEY}` },
      body: JSON.stringify(payload)
    });
    if (!r.ok) {
      const txt = await r.text();
      return res.status(502).json({ error: 'SendGrid error', details: txt });
    }
    return res.json({ ok: true });
  } catch (err) {
    console.error('send-welcome-email failed', err);
    return res.status(500).json({ error: 'send email failed' });
  }
});

// Expose alerts (reads active alerts from Supabase)
app.get('/alerts', async (req, res) => {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) return res.status(500).json({ error: 'Supabase URL or service role key not configured on server.' });
  try {
    const r = await fetch(`${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/alerts?select=*&active=eq.true&order=created_at.desc`, {
      method: 'GET',
      headers: {
        'apikey': SUPABASE_SERVICE_ROLE_KEY,
        'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`
      }
    });
    if (!r.ok) {
      const txt = await r.text();
      return res.status(502).json({ error: 'Supabase alerts error', details: txt });
    }
    const data = await r.json();
    return res.json({ alerts: data });
  } catch (err) {
    console.error('alerts fetch failed', err);
    return res.status(500).json({ error: 'alerts fetch failed' });
  }
});
