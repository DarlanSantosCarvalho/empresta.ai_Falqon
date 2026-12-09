import { cn } from "@/lib/utils";
import { STATUS, type StatusVisual } from "@/lib/status";

export function StatusBadge({ status, className }: { status: StatusVisual; className?: string }) {
  const { rotulo, classe } = STATUS[status];
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium whitespace-nowrap",
        classe,
        className,
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {rotulo}
    </span>
  );
}
