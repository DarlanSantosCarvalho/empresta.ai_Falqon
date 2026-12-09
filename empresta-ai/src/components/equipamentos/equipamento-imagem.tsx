"use client";

import { useState } from "react";
import { Cable, Camera, Laptop, Monitor, Smartphone, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const ICONES: Record<string, LucideIcon> = {
  notebooks: Laptop,
  monitores: Monitor,
  celulares: Smartphone,
  cameras: Camera,
  acessorios: Cable,
};

export function IconeCategoria({ slug, className }: { slug: string; className?: string }) {
  const Icone = ICONES[slug] ?? Laptop;
  return <Icone className={className} aria-hidden />;
}

/** Imagem do equipamento por URL, com placeholder da categoria se faltar ou falhar. */
export function EquipamentoImagem({ url, alt, categoria, className }: { url: string | null; alt: string; categoria: string; className?: string }) {
  const [erro, setErro] = useState(false);
  return (
    <div className={cn("relative flex items-center justify-center overflow-hidden bg-surface-high/60 text-outline", className)}>
      {url && !erro ? (
        // Imagens externas por URL (sem upload); next/image exigiria allowlist de domínios.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={alt} className="size-full object-cover" loading="lazy" onError={() => setErro(true)} />
      ) : (
        <IconeCategoria slug={categoria} className="size-14 stroke-[1.25]" />
      )}
    </div>
  );
}
