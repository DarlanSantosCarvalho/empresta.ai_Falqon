import { Skeleton } from "@/components/ui/skeleton";

export default function Carregando() {
  return (
    <div aria-busy="true" aria-label="Carregando equipamento">
      <Skeleton className="mb-6 h-5 w-72" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-8">
        <Skeleton className="aspect-[16/10] w-full rounded-xl" />
        <div className="flex flex-col gap-4">
          <Skeleton className="h-6 w-64" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>
      </div>
      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
        <Skeleton className="h-96 rounded-xl" />
        <Skeleton className="h-96 rounded-xl" />
      </div>
    </div>
  );
}
