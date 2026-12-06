import { cn } from "@/lib/utils";

const tones: Record<string, string> = {
  "Under review": "bg-amber-50 text-amber-800 ring-amber-200",
  "Clarification needed": "bg-rose-50 text-rose-800 ring-rose-200",
  "Approved for inspection": "bg-sky-50 text-sky-800 ring-sky-200",
  Approved: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  Draft: "bg-stone-100 text-stone-700 ring-stone-200",
  "Moderate severity": "bg-orange-50 text-orange-800 ring-orange-200",
  "High confidence": "bg-emerald-50 text-emerald-800 ring-emerald-200",
};

export function StatusBadge({ label, className }: { label: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold tracking-[0.01em] ring-1 ring-inset",
        tones[label] ?? "bg-stone-100 text-stone-700 ring-stone-200",
        className,
      )}
    >
      {label}
    </span>
  );
}
