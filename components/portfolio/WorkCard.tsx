import Link from "next/link";
import type { Work } from "@/lib/works";
import { Panel } from "@/components/manga/Panel";

export function WorkCard({ work, imageUrl }: { work: Work; imageUrl: string }) {
  return (
    <Link href={`/work/${work.slug}`} className="block focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink">
      <Panel className="overflow-hidden">
        <img src={imageUrl} alt={work.title} width={600} height={400}
             loading="lazy"
             className="aspect-[3/2] w-full object-cover" />
        <div className="border-t-4 border-ink p-3">
          <h3 className="font-display text-lg italic">{work.title}</h3>
          {work.category && (
            <p className="text-xs font-bold uppercase tracking-wider opacity-70">{work.category}</p>
          )}
        </div>
      </Panel>
    </Link>
  );
}
