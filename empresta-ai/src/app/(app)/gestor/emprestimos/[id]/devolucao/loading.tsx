import { Skeleton } from "@/components/ui/skeleton";

export default function Carregando() {
  return (
    <div className="mx-auto max-w-4xl" aria-busy="true" aria-label="Carregando">
      <Skeleton className="h-11 w-64" />
      <Skeleton className="mt-6 h-40 rounded-xl" />
      <Skeleton className="mt-8 h-7 w-72" />
      <div className="mt-6 flex flex-col gap-3">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-20 rounded-xl" />
        ))}
      </div>
    </div>
  );
}
