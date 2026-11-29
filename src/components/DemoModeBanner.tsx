import { Info } from "lucide-react";

interface DemoModeBannerProps {
  text?: string;
}

export function DemoModeBanner({ text }: DemoModeBannerProps) {
  return (
    <div
      role="status"
      className="border-b border-amber-300 bg-amber-50 px-4 py-2 text-xs sm:text-sm font-medium text-amber-950 flex items-center justify-center gap-2 text-center"
    >
      <Info className="h-4 w-4 shrink-0 text-amber-800" aria-hidden="true" />
      <span>
        {text ||
          "Demo Mode — Simulated AI / In-Memory Session (Not persisted to a hospital database)"}
      </span>
    </div>
  );
}
