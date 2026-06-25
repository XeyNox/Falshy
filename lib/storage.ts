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
