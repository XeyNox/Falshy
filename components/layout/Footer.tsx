const ICONS = [
  { name: "github", href: "https://github.com/XeyNox" },
  { name: "twitter", href: "https://twitter.com/" },
  { name: "linkedin", href: "https://www.linkedin.com/" },
];

export function Footer() {
  return (
    <footer className="border-t-4 border-ink bg-paper">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 py-8 sm:flex-row sm:justify-between sm:px-6">
        <nav aria-label="Réseaux sociaux" className="flex gap-3">
          {ICONS.map((i) => (
            <a key={i.name} href={i.href} target="_blank" rel="noopener"
               aria-label={i.name} className="transition-transform hover:scale-110">
              <img src={`https://unpkg.com/lucide-static@latest/icons/${i.name}.svg`}
                   alt={i.name} width={22} height={22} />
            </a>
          ))}
        </nav>
        <p className="text-xs font-medium opacity-80">© 2026 Falshy. Tous droits réservés.</p>
      </div>
    </footer>
  );
}
