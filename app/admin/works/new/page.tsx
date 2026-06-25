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
