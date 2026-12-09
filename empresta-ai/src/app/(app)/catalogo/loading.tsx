import { Skeleton } from "@/components/ui/skeleton";

export default function Carregando() {
  return (
    <div aria-busy="true" aria-label="Carregando catálogo">
      <Skeleton className="h-9 w-40 lg:h-11" />
      <Skeleton className="mt-2 h-5 w-64" />
      <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:justify-between">
        <Skeleton className="h-11 w-full sm:max-w-md" />
        <Skeleton className="h-11 w-48" />
      </div>
      <div className="mt-4 flex gap-2 overflow-hidden">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-11 w-28 shrink-0 rounded-full" />
        ))}
      </div>
      <div className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="overflow-hidden rounded-xl border bg-card">
            <Skeleton className="aspect-[16/10] w-full rounded-none" />
            <div className="flex flex-col gap-3 p-4">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-4 w-32" />
              <Skeleton className="mt-2 h-11 w-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
