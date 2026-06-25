# Falshy Portfolio — Phase 1 (Fondation + Portfolio) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a deployed manga-styled portfolio site where the public browses published works and an admin (Falshy) logs in to create, edit, reorder and delete works with image upload.

**Architecture:** Next.js (App Router, TypeScript) renders public pages as Server Components reading from a Supabase Postgres database through a single data-access module (`lib/works.ts`). Images live in a Supabase Storage bucket. Admin routes are protected by middleware + server-side session checks; mutations run as Server Actions. Row Level Security enforces "public reads published rows, admin writes everything".

**Tech Stack:** Next.js (App Router), TypeScript, Tailwind CSS v4, Supabase (Postgres + Auth + Storage), Vitest + React Testing Library, deployed on Vercel.

## Global Constraints

- Language of all UI copy: **French**.
- TypeScript strict mode on; no `any` in committed code.
- Data access to Supabase happens **only** through `lib/works.ts` and `lib/storage.ts`. Pages/components never call `supabase.from(...)` directly.
- Data-access and storage functions take a Supabase client as their first argument (dependency injection) so they are unit-testable with a mock.
- Every mutation re-checks the admin session server-side; never rely on middleware alone.
- Drafts (`published = false`) must never be returned by public queries.
- Images render with fixed `width`/`height` (or `fill` + sized container) to avoid CLS.
- Accessibility floor: visible keyboard focus, `prefers-reduced-motion` respected, `alt` on images, responsive to mobile.
- Secrets: `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` only on the client. Service-role key is server-only and never imported into client components. `.env.local` is gitignored; `.env.example` is committed.

---

## File Structure

```
package.json, tsconfig.json, next.config.ts, vitest.config.ts, vitest.setup.ts
.env.example                       → documented env var names (no secrets)
app/
  globals.css                      → Tailwind import + base tokens
  layout.tsx                       → root layout: fonts, <Header>, <Footer>
  page.tsx                         → home (manga hero + latest works)
  work/page.tsx                    → public gallery (published works)
  work/[slug]/page.tsx             → public work detail
  admin/login/page.tsx             → admin login form
  admin/layout.tsx                 → admin shell (session-guarded)
  admin/page.tsx                   → dashboard: list works + actions
  admin/works/new/page.tsx         → create work form
  admin/works/[id]/page.tsx        → edit/delete work form
  admin/actions.ts                 → Server Actions (create/update/delete/login/logout)
components/
  manga/Panel.tsx, SpeechBubble.tsx, MotionLines.tsx, Button.tsx, Heading.tsx
  layout/Header.tsx, Footer.tsx
  portfolio/WorkCard.tsx, WorkGrid.tsx
  admin/WorkForm.tsx
lib/
  supabase/client.ts               → browser client
  supabase/server.ts               → server client (reads cookies)
  works.ts                         → data access: Work type + CRUD
  storage.ts                       → image upload + public URL helpers
  slug.ts                          → slugify / isValidSlug / uniqueSlug
middleware.ts                      → guard /admin/* (except /admin/login)
supabase/migrations/0001_init.sql  → works table + RLS + storage bucket policies
docs/                              → spec + this plan
```

Each `lib/*` file has one responsibility and is unit-tested. Components are presentational and tested with React Testing Library. Pages wire data + components and get a smoke render test where practical.

---

## Task 1: Scaffold Next.js + TypeScript + Tailwind + Vitest

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `app/layout.tsx`, `app/page.tsx`, `app/globals.css`, `vitest.config.ts`, `vitest.setup.ts`, `.gitignore`, `.env.example`
- Test: `lib/__smoke__/smoke.test.ts`

**Interfaces:**
- Produces: a runnable Next.js app and a working `vitest` test runner that later tasks extend.

- [ ] **Step 1: Create the project with the Next.js CLI**

Run (non-interactive):
```bash
npx create-next-app@latest . --ts --tailwind --app --eslint --src-dir=false --import-alias "@/*" --no-turbopack --use-npm --yes
```
Expected: scaffolds `app/`, `package.json`, `tsconfig.json`, Tailwind wired in `app/globals.css`. If the directory-not-empty prompt blocks it, scaffold in a temp dir and move files in, preserving `docs/` and `README.md`.

- [ ] **Step 2: Add test tooling**

Run:
```bash
npm install -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event
```

- [ ] **Step 3: Configure Vitest**

Create `vitest.config.ts`:
```ts
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { "@": fileURLToPath(new URL("./", import.meta.url)) } },
  test: { environment: "jsdom", globals: true, setupFiles: ["./vitest.setup.ts"] },
});
```
Create `vitest.setup.ts`:
```ts
import "@testing-library/jest-dom/vitest";
```
Add to `package.json` `"scripts"`: `"test": "vitest run"`, `"test:watch": "vitest"`.

- [ ] **Step 4: Write the smoke test**

Create `lib/__smoke__/smoke.test.ts`:
```ts
import { describe, it, expect } from "vitest";

describe("toolchain", () => {
  it("runs vitest", () => {
    expect(1 + 1).toBe(2);
  });
});
```

- [ ] **Step 5: Run the smoke test**

Run: `npm test`
Expected: PASS (1 test).

- [ ] **Step 6: Verify the app builds**

Run: `npm run build`
Expected: build succeeds.

- [ ] **Step 7: Add env template and gitignore entry**

Create `.env.example`:
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```
Ensure `.gitignore` contains `.env*.local` and `.env.local`.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "chore: scaffold next.js + tailwind + vitest"
```

---

## Task 2: Slug helpers (pure, TDD)

**Files:**
- Create: `lib/slug.ts`
- Test: `lib/slug.test.ts`

**Interfaces:**
- Produces:
  - `slugify(input: string): string`
  - `isValidSlug(slug: string): boolean`
  - `uniqueSlug(base: string, exists: (s: string) => Promise<boolean>): Promise<string>`

- [ ] **Step 1: Write the failing tests**

Create `lib/slug.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { slugify, isValidSlug, uniqueSlug } from "./slug";

describe("slugify", () => {
  it("lowercases, strips accents, hyphenates", () => {
    expect(slugify("Été à l'Encre!")).toBe("ete-a-l-encre");
  });
  it("collapses repeats and trims hyphens", () => {
    expect(slugify("  Hello   World  ")).toBe("hello-world");
  });
  it("returns 'oeuvre' for empty input", () => {
    expect(slugify("***")).toBe("oeuvre");
  });
});

describe("isValidSlug", () => {
  it("accepts lowercase, digits, hyphens", () => {
    expect(isValidSlug("hero-2")).toBe(true);
  });
  it("rejects uppercase and spaces", () => {
    expect(isValidSlug("Hero 2")).toBe(false);
  });
});

describe("uniqueSlug", () => {
  it("returns base when free", async () => {
    expect(await uniqueSlug("art", async () => false)).toBe("art");
  });
  it("appends a counter when taken", async () => {
    const taken = new Set(["art", "art-2"]);
    expect(await uniqueSlug("art", async (s) => taken.has(s))).toBe("art-3");
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run lib/slug.test.ts`
Expected: FAIL ("Cannot find module './slug'").

- [ ] **Step 3: Implement `lib/slug.ts`**

```ts
export function slugify(input: string): string {
  const slug = input
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "oeuvre";
}

export function isValidSlug(slug: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
}

export async function uniqueSlug(
  base: string,
  exists: (s: string) => Promise<boolean>,
): Promise<string> {
  const root = slugify(base);
  if (!(await exists(root))) return root;
  let n = 2;
  while (await exists(`${root}-${n}`)) n++;
  return `${root}-${n}`;
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run lib/slug.test.ts`
Expected: PASS (7 assertions).

- [ ] **Step 5: Commit**

```bash
git add lib/slug.ts lib/slug.test.ts
git commit -m "feat: slug helpers"
```

---

## Task 3: Database migration — works table, RLS, storage bucket

**Files:**
- Create: `supabase/migrations/0001_init.sql`, `docs/supabase-setup.md`

**Interfaces:**
- Produces: the `works` table schema and `works` storage bucket that `lib/works.ts` and `lib/storage.ts` rely on. No automated test (SQL applied in Supabase dashboard); verification is manual and documented.

- [ ] **Step 1: Write the migration SQL**

Create `supabase/migrations/0001_init.sql`:
```sql
-- Works table
create table if not exists public.works (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text,
  category text,
  image_path text not null,
  published boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists works_published_order_idx
  on public.works (published, sort_order);

-- Row Level Security
alter table public.works enable row level security;

-- Public can read only published works
create policy "public reads published works"
  on public.works for select
  using (published = true);

-- Authenticated admin can read everything (incl. drafts)
create policy "admin reads all works"
  on public.works for select to authenticated
  using (true);

-- Authenticated admin can write
create policy "admin inserts works"
  on public.works for insert to authenticated with check (true);
create policy "admin updates works"
  on public.works for update to authenticated using (true) with check (true);
create policy "admin deletes works"
  on public.works for delete to authenticated using (true);

-- Storage bucket for images (public read)
insert into storage.buckets (id, name, public)
values ('works', 'works', true)
on conflict (id) do nothing;

create policy "public reads work images"
  on storage.objects for select
  using (bucket_id = 'works');
create policy "admin uploads work images"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'works');
create policy "admin updates work images"
  on storage.objects for update to authenticated
  using (bucket_id = 'works');
create policy "admin deletes work images"
  on storage.objects for delete to authenticated
  using (bucket_id = 'works');
```

- [ ] **Step 2: Document how to apply it and create the admin user**

Create `docs/supabase-setup.md`:
```markdown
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
```

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/0001_init.sql docs/supabase-setup.md
git commit -m "feat: db migration for works + RLS + storage bucket"
```

---

## Task 4: Supabase clients

**Files:**
- Create: `lib/supabase/client.ts`, `lib/supabase/server.ts`
- Modify: `package.json` (add deps)

**Interfaces:**
- Produces:
  - `createBrowserClient(): SupabaseClient` (default export `createClient`) — for client components.
  - `createServerClient(): Promise<SupabaseClient>` — reads/writes auth cookies in Server Components/Actions.

- [ ] **Step 1: Install Supabase packages**

Run:
```bash
npm install @supabase/supabase-js @supabase/ssr
```

- [ ] **Step 2: Implement the browser client**

Create `lib/supabase/client.ts`:
```ts
import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
```

- [ ] **Step 3: Implement the server client**

Create `lib/supabase/server.ts`:
```ts
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (toSet) => {
          try {
            toSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // called from a Server Component without a mutable cookie store; ignore
          }
        },
      },
    },
  );
}
```

- [ ] **Step 4: Typecheck**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 5: Commit**

```bash
git add lib/supabase package.json package-lock.json
git commit -m "feat: supabase browser + server clients"
```

---

## Task 5: Data-access layer `lib/works.ts` (TDD with mocked client)

**Files:**
- Create: `lib/works.ts`
- Test: `lib/works.test.ts`

**Interfaces:**
- Consumes: a Supabase-like client (`{ from(table).select/insert/update/delete/eq/order/single }`).
- Produces:
  - `interface Work { id: string; slug: string; title: string; description: string | null; category: string | null; image_path: string; published: boolean; sort_order: number; created_at: string; }`
  - `interface WorkInput { slug: string; title: string; description?: string | null; category?: string | null; image_path: string; published?: boolean; sort_order?: number; }`
  - `listPublished(c): Promise<Work[]>`
  - `listAll(c): Promise<Work[]>`
  - `getBySlug(c, slug: string): Promise<Work | null>`
  - `getById(c, id: string): Promise<Work | null>`
  - `slugExists(c, slug: string): Promise<boolean>`
  - `createWork(c, input: WorkInput): Promise<Work>`
  - `updateWork(c, id: string, patch: Partial<WorkInput>): Promise<Work>`
  - `deleteWork(c, id: string): Promise<void>`
  - Here `c` is `SupabaseClient` from `@supabase/supabase-js`.

- [ ] **Step 1: Write the failing tests with a chainable mock**

Create `lib/works.test.ts`:
```ts
import { describe, it, expect, vi } from "vitest";
import { listPublished, getBySlug, createWork } from "./works";
import type { SupabaseClient } from "@supabase/supabase-js";

// Minimal chainable query-builder mock that resolves to {data,error}.
function mockClient(result: { data: unknown; error: unknown }) {
  const builder: Record<string, unknown> = {};
  for (const m of ["select", "insert", "update", "delete", "eq", "order"]) {
    builder[m] = vi.fn(() => builder);
  }
  builder.single = vi.fn(() => Promise.resolve(result));
  // awaiting the builder itself resolves to result (for list queries)
  (builder as { then: unknown }).then = (res: (v: unknown) => unknown) =>
    Promise.resolve(result).then(res);
  return { from: vi.fn(() => builder), _builder: builder } as unknown as
    SupabaseClient & { _builder: typeof builder };
}

describe("listPublished", () => {
  it("queries works, ordered, and returns rows", async () => {
    const rows = [{ id: "1", slug: "a", title: "A", image_path: "p",
      description: null, category: null, published: true, sort_order: 0,
      created_at: "t" }];
    const c = mockClient({ data: rows, error: null });
    const out = await listPublished(c);
    expect(c.from).toHaveBeenCalledWith("works");
    expect(out).toEqual(rows);
  });
  it("throws on error", async () => {
    const c = mockClient({ data: null, error: { message: "boom" } });
    await expect(listPublished(c)).rejects.toThrow("boom");
  });
});

describe("getBySlug", () => {
  it("returns null when not found", async () => {
    const c = mockClient({ data: null, error: { code: "PGRST116", message: "no rows" } });
    expect(await getBySlug(c, "missing")).toBeNull();
  });
});

describe("createWork", () => {
  it("inserts and returns the created row", async () => {
    const row = { id: "9", slug: "new", title: "New", image_path: "p",
      description: null, category: null, published: false, sort_order: 0,
      created_at: "t" };
    const c = mockClient({ data: row, error: null });
    const out = await createWork(c, { slug: "new", title: "New", image_path: "p" });
    expect(out).toEqual(row);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run lib/works.test.ts`
Expected: FAIL ("Cannot find module './works'").

- [ ] **Step 3: Implement `lib/works.ts`**

```ts
import type { SupabaseClient } from "@supabase/supabase-js";

export interface Work {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  category: string | null;
  image_path: string;
  published: boolean;
  sort_order: number;
  created_at: string;
}

export interface WorkInput {
  slug: string;
  title: string;
  description?: string | null;
  category?: string | null;
  image_path: string;
  published?: boolean;
  sort_order?: number;
}

const COLUMNS =
  "id, slug, title, description, category, image_path, published, sort_order, created_at";

export async function listPublished(c: SupabaseClient): Promise<Work[]> {
  const { data, error } = await c
    .from("works")
    .select(COLUMNS)
    .eq("published", true)
    .order("sort_order", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as Work[];
}

export async function listAll(c: SupabaseClient): Promise<Work[]> {
  const { data, error } = await c
    .from("works")
    .select(COLUMNS)
    .order("sort_order", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as Work[];
}

export async function getBySlug(c: SupabaseClient, slug: string): Promise<Work | null> {
  const { data, error } = await c.from("works").select(COLUMNS).eq("slug", slug).single();
  if (error) {
    if (error.code === "PGRST116") return null; // no rows
    throw new Error(error.message);
  }
  return data as Work;
}

export async function getById(c: SupabaseClient, id: string): Promise<Work | null> {
  const { data, error } = await c.from("works").select(COLUMNS).eq("id", id).single();
  if (error) {
    if (error.code === "PGRST116") return null;
    throw new Error(error.message);
  }
  return data as Work;
}

export async function slugExists(c: SupabaseClient, slug: string): Promise<boolean> {
  const { data, error } = await c.from("works").select("id").eq("slug", slug).single();
  if (error && error.code !== "PGRST116") throw new Error(error.message);
  return data != null;
}

export async function createWork(c: SupabaseClient, input: WorkInput): Promise<Work> {
  const { data, error } = await c.from("works").insert(input).select(COLUMNS).single();
  if (error) throw new Error(error.message);
  return data as Work;
}

export async function updateWork(
  c: SupabaseClient,
  id: string,
  patch: Partial<WorkInput>,
): Promise<Work> {
  const { data, error } = await c
    .from("works")
    .update(patch)
    .eq("id", id)
    .select(COLUMNS)
    .single();
  if (error) throw new Error(error.message);
  return data as Work;
}

export async function deleteWork(c: SupabaseClient, id: string): Promise<void> {
  const { error } = await c.from("works").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run lib/works.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/works.ts lib/works.test.ts
git commit -m "feat: works data-access layer"
```

---

## Task 6: Storage helpers `lib/storage.ts`

**Files:**
- Create: `lib/storage.ts`
- Test: `lib/storage.test.ts`

**Interfaces:**
- Consumes: Supabase client `storage.from("works")`.
- Produces:
  - `BUCKET = "works"`
  - `imageObjectPath(id: string, fileName: string): string` — returns `${id}.${ext}`, lowercased ext.
  - `uploadWorkImage(c, id: string, file: File): Promise<string>` — uploads, returns stored path.
  - `publicImageUrl(c, path: string): string` — public URL for an object path.
  - `removeWorkImage(c, path: string): Promise<void>`

- [ ] **Step 1: Write the failing test for the pure helper**

Create `lib/storage.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { imageObjectPath } from "./storage";

describe("imageObjectPath", () => {
  it("builds id.ext lowercased", () => {
    expect(imageObjectPath("abc", "Cover.PNG")).toBe("abc.png");
  });
  it("defaults to .bin when no extension", () => {
    expect(imageObjectPath("abc", "noext")).toBe("abc.bin");
  });
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `npx vitest run lib/storage.test.ts`
Expected: FAIL (module not found).

- [ ] **Step 3: Implement `lib/storage.ts`**

```ts
import type { SupabaseClient } from "@supabase/supabase-js";

export const BUCKET = "works";

export function imageObjectPath(id: string, fileName: string): string {
  const dot = fileName.lastIndexOf(".");
  const ext = dot > -1 ? fileName.slice(dot + 1).toLowerCase() : "bin";
  return `${id}.${ext}`;
}

export async function uploadWorkImage(
  c: SupabaseClient,
  id: string,
  file: File,
): Promise<string> {
  const path = imageObjectPath(id, file.name);
  const { error } = await c.storage
    .from(BUCKET)
    .upload(path, file, { upsert: true, contentType: file.type });
  if (error) throw new Error(error.message);
  return path;
}

export function publicImageUrl(c: SupabaseClient, path: string): string {
  return c.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

export async function removeWorkImage(c: SupabaseClient, path: string): Promise<void> {
  const { error } = await c.storage.from(BUCKET).remove([path]);
  if (error) throw new Error(error.message);
}
```

- [ ] **Step 4: Run to verify it passes**

Run: `npx vitest run lib/storage.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/storage.ts lib/storage.test.ts
git commit -m "feat: storage helpers for work images"
```

---

## Task 7: Manga design system — visual direction + base components

> This task starts with a dedicated design pass (the prototype was rejected; the look is reconceived). Decide palette, typography and the one "signature" device BEFORE coding, then build the components to that decision.

**Files:**
- Create: `components/manga/Panel.tsx`, `SpeechBubble.tsx`, `MotionLines.tsx`, `Button.tsx`, `Heading.tsx`
- Modify: `app/globals.css` (font imports + design tokens as Tailwind theme), `app/layout.tsx` (apply base fonts/background)
- Test: `components/manga/Panel.test.tsx`, `Button.test.tsx`, `SpeechBubble.test.tsx`

**Interfaces:**
- Produces:
  - `Panel({ children, className }: { children: ReactNode; className?: string })` — bordered comic cell.
  - `SpeechBubble({ children, className }: { children: ReactNode; className?: string })` — bubble with tail.
  - `MotionLines({ className }: { className?: string })` — decorative speed lines, `aria-hidden`.
  - `Button({ href, children, variant, className }: { href?: string; children: ReactNode; variant?: "primary" | "ghost"; className?: string })` — renders `<a>` if `href`, else `<button>`.
  - `Heading({ as, children, className }: { as?: "h1" | "h2" | "h3"; children: ReactNode; className?: string })`.

- [ ] **Step 1: Design pass (no code yet)**

Use the `frontend-design` skill to choose, for the manga direction, a concrete token set: 4–6 named hex colors, a display + body + utility font pairing, and one signature device (e.g. the panel-gutter composition or the speech-bubble treatment). Write the chosen tokens as a short comment block at the top of `app/globals.css`. Do not reuse the rejected prototype's palette.

- [ ] **Step 2: Wire fonts + tokens in `app/globals.css`**

Add the Google Fonts `@import` for the chosen display/body faces at the top of `app/globals.css`, then declare tokens via Tailwind v4 `@theme` so they become utilities, e.g.:
```css
@import url("https://fonts.googleapis.com/css2?family=<DISPLAY>&family=Inter:wght@400;600;800;900&display=swap");
@import "tailwindcss";

@theme {
  --color-ink: #111111;          /* example — replace with chosen palette */
  --color-paper: #f7f3e9;
  --color-accent: #ff4d6d;
  --font-display: "<DISPLAY>", sans-serif;
  --font-body: "Inter", sans-serif;
}
```
Set `body` to `bg-paper text-ink font-body` in `app/layout.tsx`.

- [ ] **Step 3: Write failing component tests**

Create `components/manga/Panel.test.tsx`:
```tsx
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Panel } from "./Panel";

describe("Panel", () => {
  it("renders children and merges className", () => {
    render(<Panel className="extra">Case</Panel>);
    const el = screen.getByText("Case");
    expect(el).toBeInTheDocument();
    expect(el.className).toContain("extra");
  });
});
```
Create `components/manga/Button.test.tsx`:
```tsx
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Button } from "./Button";

describe("Button", () => {
  it("renders an anchor when href is given", () => {
    render(<Button href="/work">Voir</Button>);
    expect(screen.getByRole("link", { name: "Voir" })).toHaveAttribute("href", "/work");
  });
  it("renders a button when no href", () => {
    render(<Button>Envoyer</Button>);
    expect(screen.getByRole("button", { name: "Envoyer" })).toBeInTheDocument();
  });
});
```
Create `components/manga/SpeechBubble.test.tsx`:
```tsx
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { SpeechBubble } from "./SpeechBubble";

describe("SpeechBubble", () => {
  it("renders its content", () => {
    render(<SpeechBubble>Salut</SpeechBubble>);
    expect(screen.getByText("Salut")).toBeInTheDocument();
  });
});
```

- [ ] **Step 4: Run to verify they fail**

Run: `npx vitest run components/manga`
Expected: FAIL (modules not found).

- [ ] **Step 5: Implement the components**

Create `components/manga/Panel.tsx`:
```tsx
import type { ReactNode } from "react";

export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`border-4 border-ink bg-paper shadow-[8px_8px_0_0_theme(colors.ink)] ${className}`}
    >
      {children}
    </div>
  );
}
```
Create `components/manga/SpeechBubble.tsx`:
```tsx
import type { ReactNode } from "react";

export function SpeechBubble({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`relative inline-block rounded-2xl border-2 border-ink bg-white p-4 ${className}`}>
      {children}
      <span
        aria-hidden="true"
        className="absolute -bottom-3 left-6 h-5 w-5 rotate-45 border-b-2 border-r-2 border-ink bg-white"
      />
    </div>
  );
}
```
Create `components/manga/MotionLines.tsx`:
```tsx
export function MotionLines({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none -skew-x-12 bg-[repeating-linear-gradient(90deg,theme(colors.ink)_0_4px,transparent_4px_14px)] opacity-10 motion-reduce:hidden ${className}`}
    />
  );
}
```
Create `components/manga/Heading.tsx`:
```tsx
import type { ReactNode } from "react";

export function Heading({
  as: Tag = "h2",
  children,
  className = "",
}: {
  as?: "h1" | "h2" | "h3";
  children: ReactNode;
  className?: string;
}) {
  return (
    <Tag className={`font-display uppercase italic tracking-tight text-ink ${className}`}>
      {children}
    </Tag>
  );
}
```
Create `components/manga/Button.tsx`:
```tsx
import type { ReactNode } from "react";
import Link from "next/link";

type Props = {
  href?: string;
  children: ReactNode;
  variant?: "primary" | "ghost";
  className?: string;
  type?: "button" | "submit";
};

const base =
  "inline-flex items-center gap-2 border-4 border-ink px-5 py-2.5 text-sm font-extrabold uppercase tracking-wider shadow-[5px_5px_0_0_theme(colors.ink)] transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink active:translate-x-1 active:translate-y-1 active:shadow-none motion-reduce:transition-none";

export function Button({ href, children, variant = "primary", className = "", type = "button" }: Props) {
  const color = variant === "primary" ? "bg-accent text-white" : "bg-paper text-ink";
  const cls = `${base} ${color} ${className}`;
  if (href) return <Link href={href} className={cls}>{children}</Link>;
  return <button type={type} className={cls}>{children}</button>;
}
```

- [ ] **Step 6: Run to verify they pass**

Run: `npx vitest run components/manga`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add components/manga app/globals.css app/layout.tsx
git commit -m "feat: manga design system base components"
```

---

## Task 8: Header + Footer layout

**Files:**
- Create: `components/layout/Header.tsx`, `components/layout/Footer.tsx`
- Modify: `app/layout.tsx` (mount Header/Footer around `{children}`)
- Test: `components/layout/Header.test.tsx`

**Interfaces:**
- Consumes: `Button` from `components/manga`.
- Produces: `Header()`, `Footer()` — no props.

- [ ] **Step 1: Write the failing test**

Create `components/layout/Header.test.tsx`:
```tsx
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Header } from "./Header";

describe("Header", () => {
  it("shows brand and gallery link", () => {
    render(<Header />);
    expect(screen.getByText("Falshy")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /portfolio/i })).toHaveAttribute("href", "/work");
  });
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `npx vitest run components/layout/Header.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement Header and Footer**

Create `components/layout/Header.tsx`:
```tsx
import Link from "next/link";

export function Header() {
  return (
    <header className="sticky top-0 z-50 border-b-4 border-ink bg-paper">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="font-display text-lg font-extrabold uppercase italic">
          Falshy
        </Link>
        <nav className="flex gap-4 text-sm font-bold uppercase tracking-wider">
          <Link href="/work" className="hover:text-accent">Portfolio</Link>
        </nav>
      </div>
    </header>
  );
}
```
Create `components/layout/Footer.tsx`:
```tsx
const ICONS = [
  { name: "github", href: "https://github.com/" },
  { name: "twitter", href: "https://twitter.com/" },
  { name: "linkedin", href: "https://www.linkedin.com/" },
];

export function Footer() {
  return (
    <footer className="border-t-4 border-ink bg-paper">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 py-8 sm:flex-row sm:justify-between sm:px-6">
        <nav aria-label="Réseaux sociaux" className="flex gap-3">
          {ICONS.map((i) => (
            <a key={i.name} href={i.href} target="_blank" rel="noopener"
               aria-label={i.name} className="transition-transform hover:scale-110">
              <img src={`https://unpkg.com/lucide-static@latest/icons/${i.name}.svg`}
                   alt={i.name} width={22} height={22} />
            </a>
          ))}
        </nav>
        <p className="text-xs font-medium opacity-80">© 2026 Falshy. Tous droits réservés.</p>
      </div>
    </footer>
  );
}
```
Modify `app/layout.tsx` to wrap `{children}` with `<Header />` … `<main>{children}</main>` … `<Footer />`.

- [ ] **Step 4: Run to verify it passes**

Run: `npx vitest run components/layout/Header.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add components/layout app/layout.tsx
git commit -m "feat: header and footer"
```

---

## Task 9: Public portfolio — WorkCard, WorkGrid, gallery + detail pages

**Files:**
- Create: `components/portfolio/WorkCard.tsx`, `components/portfolio/WorkGrid.tsx`, `app/work/page.tsx`, `app/work/[slug]/page.tsx`
- Modify: `app/page.tsx` (home shows latest works)
- Test: `components/portfolio/WorkCard.test.tsx`, `components/portfolio/WorkGrid.test.tsx`

**Interfaces:**
- Consumes: `Work` from `lib/works`, `Panel`/`Heading` from `components/manga`, server client from `lib/supabase/server`, `publicImageUrl` from `lib/storage`.
- Produces:
  - `WorkCard({ work, imageUrl }: { work: Work; imageUrl: string })`
  - `WorkGrid({ items }: { items: { work: Work; imageUrl: string }[] })`

- [ ] **Step 1: Write failing component tests**

Create `components/portfolio/WorkCard.test.tsx`:
```tsx
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { WorkCard } from "./WorkCard";
import type { Work } from "@/lib/works";

const work: Work = {
  id: "1", slug: "encre", title: "Encre", description: "desc",
  category: "illustration", image_path: "1.png", published: true,
  sort_order: 0, created_at: "t",
};

describe("WorkCard", () => {
  it("links to the work and shows title + sized image", () => {
    render(<WorkCard work={work} imageUrl="http://img/1.png" />);
    expect(screen.getByRole("link")).toHaveAttribute("href", "/work/encre");
    expect(screen.getByText("Encre")).toBeInTheDocument();
    const img = screen.getByRole("img");
    expect(img).toHaveAttribute("width");
    expect(img).toHaveAttribute("height");
    expect(img).toHaveAttribute("alt", "Encre");
  });
});
```
Create `components/portfolio/WorkGrid.test.tsx`:
```tsx
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { WorkGrid } from "./WorkGrid";
import type { Work } from "@/lib/works";

const make = (id: string): { work: Work; imageUrl: string } => ({
  work: { id, slug: `s${id}`, title: `T${id}`, description: null, category: null,
    image_path: `${id}.png`, published: true, sort_order: 0, created_at: "t" },
  imageUrl: `http://img/${id}.png`,
});

describe("WorkGrid", () => {
  it("renders one card per item", () => {
    render(<WorkGrid items={[make("1"), make("2")]} />);
    expect(screen.getAllByRole("link")).toHaveLength(2);
  });
  it("shows an empty message when no items", () => {
    render(<WorkGrid items={[]} />);
    expect(screen.getByText(/aucune œuvre/i)).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run to verify they fail**

Run: `npx vitest run components/portfolio`
Expected: FAIL.

- [ ] **Step 3: Implement the components**

Create `components/portfolio/WorkCard.tsx`:
```tsx
import Link from "next/link";
import type { Work } from "@/lib/works";
import { Panel } from "@/components/manga/Panel";

export function WorkCard({ work, imageUrl }: { work: Work; imageUrl: string }) {
  return (
    <Link href={`/work/${work.slug}`} className="block focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink">
      <Panel className="overflow-hidden">
        <img src={imageUrl} alt={work.title} width={600} height={400}
             loading="lazy"
             className="aspect-[3/2] w-full object-cover" />
        <div className="border-t-4 border-ink p-3">
          <h3 className="font-display text-lg italic">{work.title}</h3>
          {work.category && (
            <p className="text-xs font-bold uppercase tracking-wider opacity-70">{work.category}</p>
          )}
        </div>
      </Panel>
    </Link>
  );
}
```
Create `components/portfolio/WorkGrid.tsx`:
```tsx
import type { Work } from "@/lib/works";
import { WorkCard } from "./WorkCard";

export function WorkGrid({ items }: { items: { work: Work; imageUrl: string }[] }) {
  if (items.length === 0) {
    return <p className="py-16 text-center font-display text-xl italic">Aucune œuvre pour l’instant.</p>;
  }
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map(({ work, imageUrl }) => (
        <WorkCard key={work.id} work={work} imageUrl={imageUrl} />
      ))}
    </div>
  );
}
```

- [ ] **Step 4: Run to verify they pass**

Run: `npx vitest run components/portfolio`
Expected: PASS.

- [ ] **Step 5: Implement the gallery page**

Create `app/work/page.tsx`:
```tsx
import { createClient } from "@/lib/supabase/server";
import { listPublished } from "@/lib/works";
import { publicImageUrl } from "@/lib/storage";
import { WorkGrid } from "@/components/portfolio/WorkGrid";
import { Heading } from "@/components/manga/Heading";

export const dynamic = "force-dynamic";

export default async function WorkPage() {
  const c = await createClient();
  const works = await listPublished(c);
  const items = works.map((work) => ({ work, imageUrl: publicImageUrl(c, work.image_path) }));
  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Heading as="h1" className="mb-8 text-4xl sm:text-6xl">Portfolio</Heading>
      <WorkGrid items={items} />
    </section>
  );
}
```

- [ ] **Step 6: Implement the detail page**

Create `app/work/[slug]/page.tsx`:
```tsx
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getBySlug } from "@/lib/works";
import { publicImageUrl } from "@/lib/storage";
import { Panel } from "@/components/manga/Panel";
import { Heading } from "@/components/manga/Heading";

export const dynamic = "force-dynamic";

export default async function WorkDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = await createClient();
  const work = await getBySlug(c, slug);
  if (!work) notFound();
  return (
    <article className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <Heading as="h1" className="mb-6 text-3xl sm:text-5xl">{work.title}</Heading>
      <Panel className="overflow-hidden">
        <img src={publicImageUrl(c, work.image_path)} alt={work.title}
             width={1200} height={800} className="w-full object-cover" />
      </Panel>
      {work.category && (
        <p className="mt-4 text-sm font-bold uppercase tracking-wider opacity-70">{work.category}</p>
      )}
      {work.description && <p className="mt-4 max-w-prose leading-relaxed">{work.description}</p>}
    </article>
  );
}
```

- [ ] **Step 7: Implement the home page**

Replace `app/page.tsx`:
```tsx
import { createClient } from "@/lib/supabase/server";
import { listPublished } from "@/lib/works";
import { publicImageUrl } from "@/lib/storage";
import { WorkGrid } from "@/components/portfolio/WorkGrid";
import { Heading } from "@/components/manga/Heading";
import { Button } from "@/components/manga/Button";
import { Panel } from "@/components/manga/Panel";
import { MotionLines } from "@/components/manga/MotionLines";

export const dynamic = "force-dynamic";

export default async function Home() {
  const c = await createClient();
  const latest = (await listPublished(c)).slice(0, 3);
  const items = latest.map((work) => ({ work, imageUrl: publicImageUrl(c, work.image_path) }));
  return (
    <>
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <Panel className="relative overflow-hidden p-8 sm:p-12">
          <MotionLines className="absolute -right-10 top-0 h-full w-2/3" />
          <Heading as="h1" className="relative text-4xl sm:text-7xl">Falshy</Heading>
          <p className="relative mt-4 max-w-md font-semibold sm:text-lg">
            Illustrations à l’encre, personnages et univers dessinés case après case.
          </p>
          <Button href="/work" className="relative mt-6">Voir le portfolio</Button>
        </Panel>
      </section>
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <Heading as="h2" className="mb-6 text-2xl sm:text-3xl">Dernières œuvres</Heading>
        <WorkGrid items={items} />
      </section>
    </>
  );
}
```

- [ ] **Step 8: Run the full test suite and build**

Run: `npm test && npm run build`
Expected: tests PASS; build succeeds.

- [ ] **Step 9: Commit**

```bash
git add app components/portfolio
git commit -m "feat: public portfolio gallery, detail and home"
```

---

## Task 10: Admin auth — middleware, login, logout, guarded layout

**Files:**
- Create: `middleware.ts`, `app/admin/login/page.tsx`, `app/admin/layout.tsx`, `app/admin/actions.ts`
- Test: `app/admin/auth.test.ts` (unit test for the session-guard helper)

**Interfaces:**
- Consumes: server client from `lib/supabase/server`.
- Produces:
  - `requireAdmin(): Promise<User>` (in `app/admin/actions.ts`) — throws/redirects if no session; returns the user when authenticated.
  - Server Actions `login(formData)`, `logout()`.

- [ ] **Step 1: Write the failing guard test**

Create `app/admin/auth.test.ts`:
```ts
import { describe, it, expect, vi } from "vitest";

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => { throw new Error(`REDIRECT:${url}`); },
}));

import { requireAdmin } from "./actions";
import { createClient } from "@/lib/supabase/server";

function clientWithUser(user: unknown) {
  return { auth: { getUser: async () => ({ data: { user }, error: null }) } };
}

describe("requireAdmin", () => {
  it("redirects to login when no session", async () => {
    (createClient as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(clientWithUser(null));
    await expect(requireAdmin()).rejects.toThrow("REDIRECT:/admin/login");
  });
  it("returns the user when authenticated", async () => {
    (createClient as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(
      clientWithUser({ id: "u1", email: "a@b.c" }),
    );
    const user = await requireAdmin();
    expect(user).toMatchObject({ id: "u1" });
  });
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `npx vitest run app/admin/auth.test.ts`
Expected: FAIL (module not found).

- [ ] **Step 3: Implement the Server Actions and guard**

Create `app/admin/actions.ts`:
```ts
"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function requireAdmin() {
  const c = await createClient();
  const { data: { user } } = await c.auth.getUser();
  if (!user) redirect("/admin/login");
  return user;
}

export async function login(formData: FormData) {
  const email = String(formData.get("email"));
  const password = String(formData.get("password"));
  const c = await createClient();
  const { error } = await c.auth.signInWithPassword({ email, password });
  if (error) redirect("/admin/login?error=1");
  redirect("/admin");
}

export async function logout() {
  const c = await createClient();
  await c.auth.signOut();
  redirect("/admin/login");
}
```

- [ ] **Step 4: Run to verify it passes**

Run: `npx vitest run app/admin/auth.test.ts`
Expected: PASS.

- [ ] **Step 5: Implement the login page**

Create `app/admin/login/page.tsx`:
```tsx
import { login } from "../actions";
import { Panel } from "@/components/manga/Panel";
import { Heading } from "@/components/manga/Heading";
import { Button } from "@/components/manga/Button";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <section className="mx-auto max-w-md px-4 py-16">
      <Panel className="p-8">
        <Heading as="h1" className="mb-6 text-3xl">Espace admin</Heading>
        {error && <p className="mb-4 font-bold text-accent">Identifiants invalides.</p>}
        <form action={login} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1 text-sm font-bold uppercase">
            Email
            <input name="email" type="email" required
                   className="border-2 border-ink bg-white p-2" />
          </label>
          <label className="flex flex-col gap-1 text-sm font-bold uppercase">
            Mot de passe
            <input name="password" type="password" required
                   className="border-2 border-ink bg-white p-2" />
          </label>
          <Button type="submit">Se connecter</Button>
        </form>
      </Panel>
    </section>
  );
}
```

- [ ] **Step 6: Implement the guarded admin layout**

Create `app/admin/layout.tsx`:
```tsx
import type { ReactNode } from "react";
import Link from "next/link";
import { headers } from "next/headers";
import { requireAdmin, logout } from "./actions";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  // The login page renders without the guard; detect it via the request path.
  const pathname = (await headers()).get("x-pathname") ?? "";
  if (!pathname.endsWith("/admin/login")) {
    await requireAdmin();
  }
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex items-center justify-between border-b-4 border-ink pb-3">
        <Link href="/admin" className="font-display text-xl italic">Admin</Link>
        <form action={logout}>
          <button className="text-sm font-bold uppercase hover:text-accent">Déconnexion</button>
        </form>
      </div>
      {children}
    </div>
  );
}
```
> Note: the `x-pathname` header is set by middleware in Step 7 so the layout can skip the guard on the login route without causing a redirect loop.

- [ ] **Step 7: Implement middleware (session refresh + pathname header + guard)**

Create `middleware.ts`:
```ts
import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

export async function middleware(request: NextRequest) {
  const response = NextResponse.next();
  response.headers.set("x-pathname", request.nextUrl.pathname);

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (toSet) =>
          toSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          ),
      },
    },
  );
  const { data: { user } } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  if (path.startsWith("/admin") && !path.startsWith("/admin/login") && !user) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }
  return response;
}

export const config = { matcher: ["/admin/:path*"] };
```

- [ ] **Step 8: Run tests + build**

Run: `npm test && npm run build`
Expected: PASS + build success.

- [ ] **Step 9: Commit**

```bash
git add middleware.ts app/admin
git commit -m "feat: admin authentication and route guard"
```

---

## Task 11: Admin work management — WorkForm, dashboard, create/edit/delete

**Files:**
- Create: `components/admin/WorkForm.tsx`, `app/admin/page.tsx`, `app/admin/works/new/page.tsx`, `app/admin/works/[id]/page.tsx`
- Modify: `app/admin/actions.ts` (add createWorkAction/updateWorkAction/deleteWorkAction)
- Test: `app/admin/works-actions.test.ts`

**Interfaces:**
- Consumes: `requireAdmin` from `app/admin/actions`, data layer from `lib/works`, storage from `lib/storage`, `slugify`/`uniqueSlug` from `lib/slug`.
- Produces:
  - `createWorkAction(formData: FormData): Promise<void>`
  - `updateWorkAction(id: string, formData: FormData): Promise<void>`
  - `deleteWorkAction(id: string): Promise<void>`
  - `WorkForm({ action, work }: { action: (fd: FormData) => void; work?: Work })`

- [ ] **Step 1: Write the failing action test (auth guard + slug + insert)**

Create `app/admin/works-actions.test.ts`:
```ts
import { describe, it, expect, vi, beforeEach } from "vitest";

const guard = vi.fn();
const created = vi.fn();
const uploaded = vi.fn(async () => "abc.png");

vi.mock("./actions-guard", () => ({ requireAdmin: guard }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn(async () => ({})) }));
vi.mock("@/lib/works", () => ({
  createWork: (...a: unknown[]) => created(...a),
  slugExists: async () => false,
}));
vi.mock("@/lib/storage", () => ({ uploadWorkImage: uploaded }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { createWorkAction } from "./works-actions";

beforeEach(() => { guard.mockReset(); created.mockReset(); });

function fd(entries: Record<string, string | File>) {
  const f = new FormData();
  for (const [k, v] of Object.entries(entries)) f.append(k, v);
  return f;
}

describe("createWorkAction", () => {
  it("checks admin then creates with a generated slug", async () => {
    const file = new File(["x"], "Cover.png", { type: "image/png" });
    await createWorkAction(fd({ title: "Mon Œuvre", description: "", category: "illu",
      published: "on", image: file }));
    expect(guard).toHaveBeenCalled();
    expect(created).toHaveBeenCalled();
    const arg = created.mock.calls[0][1];
    expect(arg.slug).toBe("mon-oeuvre");
    expect(arg.published).toBe(true);
  });
});
```
> The test imports `requireAdmin` from a thin `./actions-guard` re-export to keep the mock simple. Create that re-export in Step 3.

- [ ] **Step 2: Run to verify it fails**

Run: `npx vitest run app/admin/works-actions.test.ts`
Expected: FAIL (modules not found).

- [ ] **Step 3: Add the guard re-export and the work actions**

Create `app/admin/actions-guard.ts`:
```ts
export { requireAdmin } from "./actions";
```
Create `app/admin/works-actions.ts`:
```ts
"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { randomUUID } from "node:crypto";
import { requireAdmin } from "./actions-guard";
import { createClient } from "@/lib/supabase/server";
import { createWork, updateWork, deleteWork, getById, slugExists } from "@/lib/works";
import { uploadWorkImage, removeWorkImage } from "@/lib/storage";
import { slugify, uniqueSlug } from "@/lib/slug";

export async function createWorkAction(formData: FormData) {
  await requireAdmin();
  const c = await createClient();
  const title = String(formData.get("title"));
  const slug = await uniqueSlug(slugify(title), (s) => slugExists(c, s));
  const id = randomUUID();
  const image = formData.get("image") as File;
  const image_path = await uploadWorkImage(c, id, image);
  await createWork(c, {
    slug,
    title,
    description: String(formData.get("description")) || null,
    category: String(formData.get("category")) || null,
    image_path,
    published: formData.get("published") === "on",
    sort_order: Number(formData.get("sort_order") ?? 0),
  });
  revalidatePath("/work");
  revalidatePath("/admin");
  redirect("/admin");
}

export async function updateWorkAction(id: string, formData: FormData) {
  await requireAdmin();
  const c = await createClient();
  const patch: Record<string, unknown> = {
    title: String(formData.get("title")),
    description: String(formData.get("description")) || null,
    category: String(formData.get("category")) || null,
    published: formData.get("published") === "on",
    sort_order: Number(formData.get("sort_order") ?? 0),
  };
  const image = formData.get("image") as File | null;
  if (image && image.size > 0) {
    patch.image_path = await uploadWorkImage(c, id, image);
  }
  await updateWork(c, id, patch);
  revalidatePath("/work");
  revalidatePath("/admin");
  redirect("/admin");
}

export async function deleteWorkAction(id: string) {
  await requireAdmin();
  const c = await createClient();
  const work = await getById(c, id);
  if (work) {
    await deleteWork(c, id);
    await removeWorkImage(c, work.image_path);
  }
  revalidatePath("/work");
  revalidatePath("/admin");
  redirect("/admin");
}
```

- [ ] **Step 4: Run to verify it passes**

Run: `npx vitest run app/admin/works-actions.test.ts`
Expected: PASS.

- [ ] **Step 5: Implement the WorkForm component**

Create `components/admin/WorkForm.tsx`:
```tsx
import type { Work } from "@/lib/works";
import { Button } from "@/components/manga/Button";

export function WorkForm({
  action,
  work,
}: {
  action: (formData: FormData) => void;
  work?: Work;
}) {
  return (
    <form action={action} className="flex max-w-xl flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm font-bold uppercase">
        Titre
        <input name="title" defaultValue={work?.title ?? ""} required
               className="border-2 border-ink bg-white p-2" />
      </label>
      <label className="flex flex-col gap-1 text-sm font-bold uppercase">
        Description
        <textarea name="description" defaultValue={work?.description ?? ""}
                  className="border-2 border-ink bg-white p-2" rows={4} />
      </label>
      <label className="flex flex-col gap-1 text-sm font-bold uppercase">
        Catégorie
        <input name="category" defaultValue={work?.category ?? ""}
               className="border-2 border-ink bg-white p-2" />
      </label>
      <label className="flex flex-col gap-1 text-sm font-bold uppercase">
        Ordre
        <input name="sort_order" type="number" defaultValue={work?.sort_order ?? 0}
               className="border-2 border-ink bg-white p-2" />
      </label>
      <label className="flex flex-col gap-1 text-sm font-bold uppercase">
        Image {work && "(laisser vide pour conserver l’actuelle)"}
        <input name="image" type="file" accept="image/*" {...(!work && { required: true })}
               className="border-2 border-ink bg-white p-2" />
      </label>
      <label className="flex items-center gap-2 text-sm font-bold uppercase">
        <input name="published" type="checkbox" defaultChecked={work?.published ?? false} />
        Publié
      </label>
      <Button type="submit">{work ? "Enregistrer" : "Créer"}</Button>
    </form>
  );
}
```

- [ ] **Step 6: Implement the dashboard list**

Create `app/admin/page.tsx`:
```tsx
import Link from "next/link";
import { requireAdmin } from "./actions";
import { createClient } from "@/lib/supabase/server";
import { listAll } from "@/lib/works";
import { Button } from "@/components/manga/Button";
import { Panel } from "@/components/manga/Panel";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  await requireAdmin();
  const c = await createClient();
  const works = await listAll(c);
  return (
    <section>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-display text-2xl italic">Œuvres ({works.length})</h1>
        <Button href="/admin/works/new">Nouvelle œuvre</Button>
      </div>
      <div className="flex flex-col gap-3">
        {works.map((w) => (
          <Panel key={w.id} className="flex items-center justify-between p-3">
            <span className="font-bold">
              {w.title}{" "}
              <span className="text-xs uppercase opacity-60">
                {w.published ? "publié" : "brouillon"}
              </span>
            </span>
            <Link href={`/admin/works/${w.id}`} className="text-sm font-bold uppercase hover:text-accent">
              Éditer
            </Link>
          </Panel>
        ))}
      </div>
    </section>
  );
}
```

- [ ] **Step 7: Implement the create page**

Create `app/admin/works/new/page.tsx`:
```tsx
import { requireAdmin } from "../../actions";
import { createWorkAction } from "../../works-actions";
import { WorkForm } from "@/components/admin/WorkForm";

export default async function NewWorkPage() {
  await requireAdmin();
  return (
    <section>
      <h1 className="mb-6 font-display text-2xl italic">Nouvelle œuvre</h1>
      <WorkForm action={createWorkAction} />
    </section>
  );
}
```

- [ ] **Step 8: Implement the edit/delete page**

Create `app/admin/works/[id]/page.tsx`:
```tsx
import { notFound } from "next/navigation";
import { requireAdmin } from "../../actions";
import { updateWorkAction, deleteWorkAction } from "../../works-actions";
import { createClient } from "@/lib/supabase/server";
import { getById } from "@/lib/works";
import { WorkForm } from "@/components/admin/WorkForm";

export default async function EditWorkPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const c = await createClient();
  const work = await getById(c, id);
  if (!work) notFound();

  const update = updateWorkAction.bind(null, id);
  const remove = deleteWorkAction.bind(null, id);

  return (
    <section>
      <h1 className="mb-6 font-display text-2xl italic">Éditer : {work.title}</h1>
      <WorkForm action={update} work={work} />
      <form action={remove} className="mt-8">
        <button className="text-sm font-bold uppercase text-accent hover:underline">
          Supprimer cette œuvre
        </button>
      </form>
    </section>
  );
}
```

- [ ] **Step 9: Run full suite + build**

Run: `npm test && npm run build`
Expected: tests PASS; build succeeds.

- [ ] **Step 10: Commit**

```bash
git add app/admin components/admin
git commit -m "feat: admin work create/edit/delete"
```

---

## Task 12: Manual end-to-end verification + deployment

**Files:**
- Modify: `README.md` (run + deploy instructions)

**Interfaces:** none (verification + docs).

- [ ] **Step 1: Configure local env**

Copy `.env.example` to `.env.local`, fill values from `docs/supabase-setup.md`, apply the migration, create the admin user.

- [ ] **Step 2: Run the dev server and verify the flows**

Run: `npm run dev`
Verify manually:
- `/admin` redirects to `/admin/login` when logged out.
- Login with the admin account succeeds.
- Create a work with an image + `published` on → appears on `/work` and `/`.
- Create a draft (published off) → NOT visible on `/work`, visible in `/admin`.
- Edit a work's title → reflected publicly. Delete → gone from `/work` and Storage.
- Resize to mobile width → layout holds; tab through → focus visible.

- [ ] **Step 3: Write README run/deploy instructions**

Replace `README.md` with: prerequisites, `npm install`, env setup pointer to `docs/supabase-setup.md`, `npm run dev`, `npm test`, and Vercel deploy steps (import repo, set the three env vars in Vercel project settings, deploy).

- [ ] **Step 4: Deploy to Vercel**

Push to GitHub, import the repo in Vercel, set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` in project settings, deploy. Verify the public gallery loads on the deployed URL.

- [ ] **Step 5: Commit**

```bash
git add README.md
git commit -m "docs: run and deploy instructions"
```

---

## Self-Review notes

- **Spec coverage:** scaffold (T1), stack/Supabase clients (T4), schema+RLS+storage (T3), data layer only via lib (T5/T6), slug (T2), design system reconceived fresh with a design pass (T7), header/footer (T8), public gallery+detail+home with CLS-safe images (T9), admin auth+guard (T10), admin CRUD with image upload + draft handling + revalidation (T11), manual e2e for every success criterion + deploy (T12). All section-10 success criteria map to T9–T12.
- **Drafts never public:** enforced twice — RLS policy (T3) and `listPublished` filter (T5); verified in T12 Step 2.
- **Type consistency:** `Work`/`WorkInput` defined in T5 and reused verbatim in T9/T11; `requireAdmin` defined in T10 and consumed in T11; `publicImageUrl`/`uploadWorkImage`/`removeWorkImage` defined in T6 and consumed in T9/T11.
- **Known follow-ups (not blockers):** reordering is via a numeric `sort_order` field in the form (no drag-and-drop in Phase 1); image optimization uses plain `<img>` with fixed dimensions (could move to `next/image` later).
