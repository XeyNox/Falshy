# Supabase setup (Phase 1)

1. Create a project at https://supabase.com.
2. Project Settings → API: copy `Project URL` and `anon public` key into `.env.local`
   as `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Copy the
   `service_role` key into `SUPABASE_SERVICE_ROLE_KEY` (server only).
3. SQL Editor → paste `supabase/migrations/0001_init.sql` → Run.
4. Authentication → Users → "Add user" → create Falshy's admin email + password.
5. ⚠️ **IMPORTANT: Disable public sign-up.** Authentication → Settings → toggle OFF
   "Enable sign-ups" (or disable email provider). **Why:** Phase 1 Row Level Security
   policies grant full read/write access to ANY authenticated user (treats all as admin).
   If public sign-up remains enabled, anyone can self-register and become admin. The
   admin account must be the only account in the system. (Phase 3 will properly scope
   access by role when visitor accounts are introduced.)
6. Authentication → Providers → Email: turn OFF "Confirm email" so the admin
   can log in immediately (single trusted account).
