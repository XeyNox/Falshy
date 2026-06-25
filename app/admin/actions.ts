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
