import { Skeleton } from "@/components/ui/skeleton";

export default function Carregando() {
  return (
    <div aria-busy="true" aria-label="Carregando">
      <Skeleton className="h-9 w-40" />
      <Skeleton className="mt-8 h-64 max-w-xl rounded-xl" />
    </div>
  );
}
