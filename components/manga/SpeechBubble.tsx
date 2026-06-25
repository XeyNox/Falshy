import type { ReactNode } from "react";

export function SpeechBubble({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`relative inline-block rounded-2xl border-2 border-ink bg-white p-4 ${className}`}
    >
      {children}
      <span
        aria-hidden="true"
        className="absolute -bottom-3 left-6 h-5 w-5 rotate-45 border-b-2 border-r-2 border-ink bg-white"
      />
    </div>
  );
}
