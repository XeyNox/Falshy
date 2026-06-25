import type { ReactNode } from "react";

export function Heading({
  as: Tag = "h2",
  children,
  className = "",
}: {
  as?: "h1" | "h2" | "h3";
  children: ReactNode;
  className?: string;
}) {
  return (
    <Tag
      className={`font-display uppercase italic tracking-tight text-ink ${className}`}
    >
      {children}
    </Tag>
  );
}
