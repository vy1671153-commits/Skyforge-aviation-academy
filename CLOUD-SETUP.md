# SKYFORGE Supabase migration

The Supabase project is linked to this GitHub repository. GitHub Pages remains the static website host; Supabase provides backend services.

## Project URL
Use the project root URL, not the REST endpoint:
`https://lwclssnvjjghcxivxsej.supabase.co`

The browser uses the publishable key only, from `supabase-config.js`. Never put a secret/service-role key in browser code or commit it to GitHub.

## Database migration
Apply `supabase/migrations/20261231000100_initial_skyforge.sql` in the Supabase SQL Editor. It creates profiles, global player presence, flight submissions, leaderboard tables, RLS policies, and a leaderboard trigger. Review the SQL and test it before production use.

## Developer administration
Deploy `supabase/functions/developer-admin/index.ts` as an Edge Function named `developer-admin`. Configure server-side secrets in Supabase:
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server-side only)
- `SKYFORGE_DEV_PASSWORD` (set privately; never commit)

The function requires a signed-in user and checks the developer password on the server. Restrict who can use the Developer Panel before public launch; a shared password alone is not a robust long-term admin identity system.

## Important status
This branch contains the initial Supabase configuration, schema, and Edge Function foundation. It is not yet a completed Firebase removal or a verified production migration. The existing Firebase references and frontend flows must be migrated and tested before merging or deploying.
