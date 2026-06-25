import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getPublishedBySlug } from "@/lib/works";
import { publicImageUrl } from "@/lib/storage";
import { Panel } from "@/components/manga/Panel";
import { Heading } from "@/components/manga/Heading";

export const dynamic = "force-dynamic";

export default async function WorkDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = await createClient();
  const work = await getPublishedBySlug(c, slug);
  if (!work) notFound();
  return (
    <article className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <Heading as="h1" className="mb-6 text-3xl sm:text-5xl">{work.title}</Heading>
      <Panel className="overflow-hidden">
        <img src={publicImageUrl(c, work.image_path)} alt={work.title}
             width={1200} height={800} className="w-full object-cover" />
      </Panel>
      {work.category && (
        <p className="mt-4 text-sm font-bold uppercase tracking-wider opacity-70">{work.category}</p>
      )}
      {work.description && <p className="mt-4 max-w-prose leading-relaxed">{work.description}</p>}
    </article>
  );
}
