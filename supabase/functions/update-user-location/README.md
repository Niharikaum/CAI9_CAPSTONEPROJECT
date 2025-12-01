# update-user-location

Supabase Edge Function to update a user's profile location safely using the service role key.

Request (POST JSON):
{
  "user_id": "<auth-user-id>",
  "lat": 12.34,
  "lng": 56.78
}

Response: 200 JSON with `data` (updated row) or 4xx/5xx with `error`.

Deploy: `supabase functions deploy update-user-location --project-ref <ref>`

Note: This function requires the `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` environment variables to be set in the Deno runtime (handled by Supabase when deploying functions).

Security & repo hygiene note:
- This repository previously contained a committed `.env` with keys; those secrets were removed from the repo and a `.env.example` was added.
- If you committed any real keys, rotate them now in the provider consoles (Google Cloud / Supabase), and update your local development secrets.
- Never commit the service role key; set it as a secret in the Supabase Functions runtime with `supabase secrets set SUPABASE_SERVICE_ROLE_KEY=<key>`.

Deploy reminder:
1. Link your project: `supabase link --project-ref <your-ref>`
2. Add the service role key to secrets: `supabase secrets set SUPABASE_SERVICE_ROLE_KEY=your_service_role_key`
3. Deploy: `supabase functions deploy update-user-location --project-ref <your-ref>`