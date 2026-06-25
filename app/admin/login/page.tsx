import { login } from "../actions";
import { Panel } from "@/components/manga/Panel";
import { Heading } from "@/components/manga/Heading";
import { Button } from "@/components/manga/Button";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <section className="mx-auto max-w-md px-4 py-16">
      <Panel className="p-8">
        <Heading as="h1" className="mb-6 text-3xl">Espace admin</Heading>
        {error && <p className="mb-4 font-bold text-accent">Identifiants invalides.</p>}
        <form action={login} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1 text-sm font-bold uppercase">
            Email
            <input name="email" type="email" required
                   className="border-2 border-ink bg-white p-2" />
          </label>
          <label className="flex flex-col gap-1 text-sm font-bold uppercase">
            Mot de passe
            <input name="password" type="password" required
                   className="border-2 border-ink bg-white p-2" />
          </label>
          <Button type="submit">Se connecter</Button>
        </form>
      </Panel>
    </section>
  );
}
