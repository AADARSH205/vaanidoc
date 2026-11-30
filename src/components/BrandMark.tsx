interface BrandMarkProps {
  size?: "sm" | "md";
}

/** Flat clinical soundwave emblem with no gradients or glow effects. */
export function BrandMark({ size = "md" }: BrandMarkProps) {
  const px = size === "sm" ? 28 : 32;
  return (
    <span className="inline-flex items-center gap-2.5">
      <img
        src="/logo.png"
        alt="VaaniDoc logo"
        width={64}
        height={64}
        className="shrink-0"
        loading="eager"
      />
      <span className="text-[17px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
        VaaniDoc
      </span>
    </span>
  );
}
