import { Info } from "lucide-react";

interface DemoModeBannerProps {
  text?: string;
}

export function DemoModeBanner({ text }: DemoModeBannerProps) {
  return (
    <div
      role="status"
      className="border-b border-[var(--status-uncertain-border)] bg-[var(--status-uncertain-bg)] px-4 py-2 text-xs sm:text-sm font-medium text-[var(--status-uncertain-ink)] flex items-center justify-center gap-2 text-center"
    >
      <Info className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
      <span>
        {text ||
          "Local preview mode: sample clinic data is stored in memory only"}
      </span>
    </div>
  );
}
