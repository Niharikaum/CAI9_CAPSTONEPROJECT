// Re-export the generated types. Replace `src/types/supabase.generated.ts` by running
// the Supabase CLI to generate real types for your project:
//
// supabase gen types typescript --project-id <project-ref> > src/types/supabase.generated.ts
//
// Re-export the generated types. Replace this file's target with the
// official generated file when you run the Supabase CLI. For now we
// re-export the local generated mock which mirrors the DB migration.
//
// To regenerate with the Supabase CLI locally, run:
// supabase gen types typescript --project-id <project-ref> > src/types/supabase.generated.ts
//
export * from './supabase.generated';
