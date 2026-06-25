import type { ReactNode } from "react";

export function Panel({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`border-4 border-ink bg-paper shadow-[8px_8px_0_0_var(--color-ink)] ${className}`}
    >
      {children}
    </div>
  );
}
