import type { SupabaseClient } from "@supabase/supabase-js";

/** Allowed work categories — single source of truth for the form and server validation. */
export const WORK_CATEGORIES = [
  "Bannières",
  "Logos",
  "Émoticônes / Badges",
  "Overlays",
  "Scènes OBS",
  "Miniatures Dessins",
  "Miniatures Collages",
] as const;

export type WorkCategory = (typeof WORK_CATEGORIES)[number];

/** Returns the value only if it is a known category, otherwise null. Never trust the form. */
export function normalizeCategory(value: unknown): WorkCategory | null {
  return (WORK_CATEGORIES as readonly string[]).includes(value as string)
    ? (value as WorkCategory)
    : null;
}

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

export async function getPublishedBySlug(c: SupabaseClient, slug: string): Promise<Work | null> {
  const { data, error } = await c
    .from("works")
    .select(COLUMNS)
    .eq("slug", slug)
    .eq("published", true)
    .single();
  if (error) {
    if (error.code === "PGRST116") return null;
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
