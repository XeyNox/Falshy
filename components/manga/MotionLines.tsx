export function MotionLines({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none -skew-x-12 bg-[repeating-linear-gradient(90deg,var(--color-ink)_0_4px,transparent_4px_14px)] opacity-10 motion-reduce:hidden ${className}`}
    />
  );
}
