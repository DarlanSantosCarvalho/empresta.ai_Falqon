import { Skeleton } from "@/components/ui/skeleton";

export default function Carregando() {
  return (
    <div aria-busy="true" aria-label="Carregando avisos">
      <Skeleton className="h-9 w-40" />
      <Skeleton className="mt-2 h-5 w-80 max-w-full" />
      <div className="mt-8 flex flex-col gap-px overflow-hidden rounded-xl border">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-24 rounded-none" />
        ))}
      </div>
    </div>
  );
}
