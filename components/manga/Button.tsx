import type { ReactNode } from "react";
import Link from "next/link";

type Props = {
  href?: string;
  children: ReactNode;
  variant?: "primary" | "ghost";
  className?: string;
  type?: "button" | "submit";
};

const base =
  "inline-flex items-center gap-2 border-4 border-ink px-5 py-2.5 text-sm font-extrabold uppercase tracking-wider shadow-[5px_5px_0_0_var(--color-ink)] transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink active:translate-x-1 active:translate-y-1 active:shadow-none motion-reduce:transition-none";

export function Button({
  href,
  children,
  variant = "primary",
  className = "",
  type = "button",
}: Props) {
  const color =
    variant === "primary" ? "bg-accent text-white" : "bg-paper text-ink";
  const cls = `${base} ${color} ${className}`;
  if (href)
    return (
      <Link href={href} className={cls}>
        {children}
      </Link>
    );
  return (
    <button type={type} className={cls}>
      {children}
    </button>
  );
}
