<#
PowerShell helper script (copy/paste) for:
- generating types with Supabase CLI
- setting function secrets
- deploying functions
- running the dev server

Before running: install the Supabase CLI and login: `npm install -g supabase` and `supabase login`.

Replace <project-ref> and secret placeholders before running.

Run this from the repository root in PowerShell.
#>

# 1) Generate TypeScript types for your DB
supabase gen types typescript --project-id <project-ref> > src/types/supabase.generated.ts

if ($LASTEXITCODE -ne 0) {
  Write-Error "Failed to generate types. Check Supabase CLI login and project-ref."
  exit 1
}

# 2) Add/Update function secrets (service role key) – do NOT put service role in .env
supabase secrets set SUPABASE_SERVICE_ROLE_KEY="<YOUR_SERVICE_ROLE_KEY>" --project-ref <project-ref>

# 3) Deploy functions (example: nearby-stations, geocode, update-user-location)
supabase functions deploy nearby-stations --project-ref <project-ref>
supabase functions deploy geocode --project-ref <project-ref>
supabase functions deploy update-user-location --project-ref <project-ref>

# 4) Start frontend dev server (no Docker required)
# Install dependencies and run the Vite dev server locally
npm install
npm run dev

# NOTE ABOUT FUNCTIONS: The Supabase CLI can run functions locally with
# `supabase functions serve`, but that command uses Docker. If you explicitly
# want to avoid Docker, skip `serve` and instead deploy functions to your
# Supabase project and invoke them remotely for testing (works without Docker).

# Example: deploy and invoke without running a local Docker-based server
#  - Deploy the function to Supabase cloud (no Docker on your machine required):
#    supabase functions deploy openai-search --project-ref <project-ref>
#  - Invoke remotely for quick testing (no Docker required):
#    supabase functions invoke openai-search --project-ref <project-ref> --body '{"query":"hello"}'

# If you prefer local rapid iteration and have Docker available, you can use:
#    supabase functions serve <function-name>
# but this will require Docker. To adhere to a no-Docker policy, use the
# deploy + invoke flow above.

Write-Host "Setup steps finished. If types were generated successfully, re-run your IDE typecheck or restart the TS server."
