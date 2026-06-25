import type { Work } from "@/lib/works";
import { WORK_CATEGORIES } from "@/lib/works";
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
        <select name="category" defaultValue={work?.category ?? ""}
                className="border-2 border-ink bg-white p-2">
          <option value="">— Aucune —</option>
          {WORK_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm font-bold uppercase">
        Ordre
        <input name="sort_order" type="number" defaultValue={work?.sort_order ?? 0}
               className="border-2 border-ink bg-white p-2" />
      </label>
      <label className="flex flex-col gap-1 text-sm font-bold uppercase">
        Image {work && "(laisser vide pour conserver l'actuelle)"}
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
