import Link from "next/link";

export function Header() {
  return (
    <header className="sticky top-0 z-50 border-b-4 border-ink bg-paper">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="font-display text-lg font-extrabold uppercase italic">
          Falshy
        </Link>
        <nav className="flex gap-4 text-sm font-bold uppercase tracking-wider">
          <Link href="/work" className="hover:text-accent">Portfolio</Link>
          <Link href="/admin/login" className="hover:text-accent">Connexion</Link>
        </nav>
      </div>
    </header>
  );
}
