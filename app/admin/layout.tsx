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
