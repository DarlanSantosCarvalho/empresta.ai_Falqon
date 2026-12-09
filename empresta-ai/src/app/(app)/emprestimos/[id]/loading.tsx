import { Skeleton } from "@/components/ui/skeleton";

export default function Carregando() {
  return (
    <div aria-busy="true" aria-label="Carregando empréstimo">
      <Skeleton className="mb-6 h-5 w-40" />
      <div className="flex gap-4">
        <Skeleton className="size-20 rounded-xl" />
        <div className="flex-1">
          <Skeleton className="h-6 w-24 rounded-full" />
          <Skeleton className="mt-3 h-9 w-72 max-w-full" />
        </div>
      </div>
      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Skeleton className="h-72 rounded-xl" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
    </div>
  );
}
