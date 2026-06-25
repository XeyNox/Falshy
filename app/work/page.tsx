import { createClient } from "@/lib/supabase/server";
import { listPublished } from "@/lib/works";
import { publicImageUrl } from "@/lib/storage";
import { WorkGrid } from "@/components/portfolio/WorkGrid";
import { Heading } from "@/components/manga/Heading";

export const dynamic = "force-dynamic";

export default async function WorkPage() {
  const c = await createClient();
  const works = await listPublished(c);
  const items = works.map((work) => ({ work, imageUrl: publicImageUrl(c, work.image_path) }));
  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Heading as="h1" className="mb-8 text-4xl sm:text-6xl">Portfolio</Heading>
      <WorkGrid items={items} />
    </section>
  );
}
