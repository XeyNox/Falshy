import type { Work } from "@/lib/works";
import { WorkCard } from "./WorkCard";

export function WorkGrid({ items }: { items: { work: Work; imageUrl: string }[] }) {
  if (items.length === 0) {
    return <p className="py-16 text-center font-display text-xl italic">Aucune œuvre pour l'instant.</p>;
  }
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map(({ work, imageUrl }) => (
        <WorkCard key={work.id} work={work} imageUrl={imageUrl} />
      ))}
    </div>
  );
}
