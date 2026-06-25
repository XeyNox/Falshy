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
