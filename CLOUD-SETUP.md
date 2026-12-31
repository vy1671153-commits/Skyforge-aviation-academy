# SKYFORGE Supabase backend

Supabase replaces Firebase for SKYFORGE account authentication, global multiplayer presence, cloud flight submissions, leaderboard updates and Developer Panel account administration. GitHub Pages remains the static website host.

## Project connection
Project URL: `https://lwclssnvjjghcxivxsej.supabase.co`

The website uses only the Supabase publishable key in `supabase-config.js`. Never put the secret/service-role key in browser code or GitHub.

## Required Supabase setup
1. In Supabase Dashboard → SQL Editor, run `supabase/migrations/20261231000100_initial_skyforge.sql`.
2. In Authentication → Providers, enable Email. Configure email confirmation as desired.
3. In Authentication → URL Configuration, set the Site URL to `https://vy1671153-commits.github.io/Skyforge-aviation-academy/` and add that URL to the allowed redirect URLs.
4. In Database → Replication / Publications, confirm `global_pilots` and `leaderboard` are included in `supabase_realtime` (the migration attempts to add both).

## Developer Panel Edge Function
Deploy `supabase/functions/developer-admin/index.ts` as an Edge Function named `developer-admin`. Set these Edge Function secrets privately in Supabase:
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY` (the project's publishable/anon key)
- `SUPABASE_SERVICE_ROLE_KEY` (secret key, server-side only)
- `SKYFORGE_DEV_PASSWORD` (developer password, server-side only)

Never paste secret values into chat, commit them to GitHub, or put them in `supabase-config.js`. The Developer Panel requires a signed-in account and checks its password inside the Edge Function. Account listing/deletion uses the service key only on the server.

## How the systems work
- Auth: email/password signup and sign-in with persistent browser sessions.
- Multiplayer: authenticated pilots publish presence, position, telemetry and combat state to `global_pilots`; Supabase Realtime updates the shared roster and remote-aircraft data.
- Leaderboard: a player submits a flight record to `flight_submissions`; a database trigger validates the recorded points and calculates XP, rank, flight count and best score. Clients can read but cannot directly write leaderboard rows.
- Developer Panel: the Edge Function lists Auth accounts (including creation and last-sign-in timestamps) and deletes selected accounts. Deleting an Auth user cascades their profile, presence, submissions and leaderboard record.

## Limitations and launch checks
The multiplayer world synchronizes clients but is not an authoritative game server; client-side combat outcomes can be manipulated. Do not describe the leaderboard as cheat-proof. Supabase Free projects can pause after inactivity. GitHub integration does not automatically deploy this Edge Function or apply SQL migrations. Complete the dashboard steps above and test two separate accounts/devices before public launch.
