import { Skeleton } from "@/components/ui/skeleton";

export default function Carregando() {
  return (
    <div className="mx-auto max-w-4xl" aria-busy="true" aria-label="Carregando histórico">
      <Skeleton className="mb-6 h-5 w-48" />
      <Skeleton className="h-28 rounded-xl" />
      <Skeleton className="mt-6 h-96 rounded-xl" />
    </div>
  );
}
