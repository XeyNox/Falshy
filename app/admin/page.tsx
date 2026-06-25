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
