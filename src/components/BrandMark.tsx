interface BrandMarkProps {
  size?: "sm" | "md";
}

/** Flat clinical soundwave emblem with no gradients or glow effects. */
export function BrandMark({ size = "md" }: BrandMarkProps) {
  const px = size === "sm" ? 28 : 32;
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg
        width={px}
        height={px}
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="32" height="32" rx="8" fill="#134E96" />
        <rect x="8.5" y="13" width="2.2" height="6" rx="1.1" fill="#FFFFFF" />
        <rect x="12.7" y="9" width="2.2" height="14" rx="1.1" fill="#FFFFFF" />
        <rect x="16.9" y="11" width="2.2" height="10" rx="1.1" fill="#FFFFFF" />
        <rect x="21.1" y="14" width="2.2" height="4" rx="1.1" fill="#FFFFFF" />
      </svg>
      <span className="text-[17px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
        VaaniDoc
      </span>
    </span>
  );
}
