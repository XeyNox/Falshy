import { createClient } from "@/lib/supabase/server";
import { listPublished } from "@/lib/works";
import { publicImageUrl } from "@/lib/storage";
import { WorkGrid } from "@/components/portfolio/WorkGrid";
import { Heading } from "@/components/manga/Heading";
import { Button } from "@/components/manga/Button";
import { Panel } from "@/components/manga/Panel";
import { MotionLines } from "@/components/manga/MotionLines";

export const dynamic = "force-dynamic";

export default async function Home() {
  const c = await createClient();
  const latest = (await listPublished(c)).slice(0, 3);
  const items = latest.map((work) => ({ work, imageUrl: publicImageUrl(c, work.image_path) }));
  return (
    <>
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <Panel className="relative overflow-hidden p-8 sm:p-12">
          <MotionLines className="absolute -right-10 top-0 h-full w-2/3" />
          <Heading as="h1" className="relative text-4xl sm:text-7xl">Falshy</Heading>
          <p className="relative mt-4 max-w-md font-semibold sm:text-lg">
            Illustrations à l'encre, personnages et univers dessinés case après case.
          </p>
          <Button href="/work" className="relative mt-6">Voir le portfolio</Button>
        </Panel>
      </section>
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <Heading as="h2" className="mb-6 text-2xl sm:text-3xl">Dernières œuvres</Heading>
        <WorkGrid items={items} />
      </section>
    </>
  );
}
