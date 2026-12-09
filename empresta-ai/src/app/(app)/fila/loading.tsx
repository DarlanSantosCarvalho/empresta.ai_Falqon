import { Skeleton } from "@/components/ui/skeleton";

export default function Carregando() {
  return (
    <div aria-busy="true" aria-label="Carregando lista de espera">
      <Skeleton className="h-9 w-56" />
      <Skeleton className="mt-2 h-5 w-96 max-w-full" />
      <div className="mt-8 flex flex-col gap-4">
        {Array.from({ length: 2 }, (_, i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>
    </div>
  );
}
