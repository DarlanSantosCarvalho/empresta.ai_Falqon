export function Avatar({ nome }: { nome: string }) {
  const iniciais = nome
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-muted-foreground" aria-hidden>
      {iniciais}
    </span>
  );
}
