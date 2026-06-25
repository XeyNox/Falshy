"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { randomUUID } from "node:crypto";
import { requireAdmin } from "./actions-guard";
import { createClient } from "@/lib/supabase/server";
import { createWork, updateWork, deleteWork, getById, slugExists, normalizeCategory } from "@/lib/works";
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
    category: normalizeCategory(formData.get("category")),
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
    category: normalizeCategory(formData.get("category")),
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
