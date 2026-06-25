# Supabase setup (Phase 1)

1. Create a project at https://supabase.com.
2. Project Settings → API: copy `Project URL` and `anon public` key into `.env.local`
   as `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Copy the
   `service_role` key into `SUPABASE_SERVICE_ROLE_KEY` (server only).
3. SQL Editor → paste `supabase/migrations/0001_init.sql` → Run.
4. Authentication → Users → "Add user" → create Falshy's admin email + password.
   (No public sign-up is enabled in Phase 1.)
5. Authentication → Providers → Email: turn OFF "Confirm email" so the admin
   can log in immediately (single trusted account).
