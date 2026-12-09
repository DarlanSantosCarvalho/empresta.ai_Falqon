import { prisma } from "@/server/db";
import { FILA_ATIVA, STATUS_ATIVOS, STATUS_OPERACIONAIS, diaISO, hoje as hojeNoFuso, livresNoPeriodo, posicaoNaFila, somarDias } from "@/lib/domain";

export type FiltrosCatalogo = { q?: string; categoria?: string; disponiveis?: boolean };

const normalizar = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export function lerEspecificacoes(json: string): Record<string, string> {
  try {
    const v: unknown = JSON.parse(json);
    if (v && typeof v === "object" && !Array.isArray(v)) {
      return Object.fromEntries(Object.entries(v).filter(([, x]) => typeof x === "string")) as Record<string, string>;
    }
  } catch {}
  return {};
}

export async function listarCategorias() {
  return prisma.category.findMany({ orderBy: { nome: "asc" }, select: { id: true, nome: true, slug: true } });
}

export async function listarCatalogo(filtros: FiltrosCatalogo, userId: string) {
  const dia = hojeNoFuso();
  const equipamentos = await prisma.equipment.findMany({
    where: { ativo: true, ...(filtros.categoria ? { category: { slug: filtros.categoria } } : {}) },
    orderBy: { nome: "asc" },
    include: {
      category: { select: { nome: true, slug: true } },
      units: { select: { status: true } },
      loans: {
        where: { status: { in: [...STATUS_ATIVOS] }, dataInicio: { lte: dia }, dataFim: { gte: dia } },
        select: { dataInicio: true, dataFim: true, status: true },
      },
      waitlist: { where: { status: { in: [...FILA_ATIVA] } }, select: { id: true, userId: true, status: true, criadoEm: true } },
    },
  });

  const termo = filtros.q ? normalizar(filtros.q.trim()) : "";
  return equipamentos
    .map((e) => {
      const specs = lerEspecificacoes(e.especificacoes);
      const operacionais = e.units.filter((u) => STATUS_OPERACIONAIS.includes(u.status)).length;
      const total = e.units.filter((u) => u.status !== "BAIXADA").length;
      const livres = livresNoPeriodo(
        operacionais,
        e.loans.map((l) => ({ inicio: l.dataInicio, fim: l.dataFim, status: l.status })),
        { inicio: dia, fim: dia },
      );
      const minha = e.waitlist.find((w) => w.userId === userId);
      return {
        id: e.id,
        nome: e.nome,
        marca: e.marca,
        imagemUrl: e.imagemUrl,
        categoria: e.category,
        prazoMaximoDias: e.prazoMaximoDias,
        resumo: Object.values(specs).slice(0, 2).join(" · "),
        busca: normalizar([e.nome, e.marca, e.descricao, e.category.nome, ...Object.values(specs)].join(" ")),
        livres,
        total,
        fila: e.waitlist.length,
        minhaPosicao: minha ? posicaoNaFila(e.waitlist, minha.id) : null,
      };
    })
    .filter((e) => (!termo || e.busca.includes(termo)) && (!filtros.disponiveis || e.livres > 0));
}

export type ItemCatalogo = Awaited<ReturnType<typeof listarCatalogo>>[number];

export const DIAS_CALENDARIO = 60;

export async function detalheEquipamento(id: string, userId: string) {
  const dia = hojeNoFuso();
  const ate = somarDias(dia, DIAS_CALENDARIO + 60);
  const e = await prisma.equipment.findUnique({
    where: { id },
    include: {
      category: { include: { checklistItems: { orderBy: { ordem: "asc" } } } },
      units: { select: { status: true, patrimonio: true }, orderBy: { patrimonio: "asc" } },
      loans: {
        where: { status: { in: [...STATUS_ATIVOS] }, dataFim: { gte: dia }, dataInicio: { lte: ate } },
        select: { dataInicio: true, dataFim: true, status: true },
      },
      waitlist: { where: { status: { in: [...FILA_ATIVA] } }, select: { id: true, userId: true, status: true, criadoEm: true } },
    },
  });
  if (!e || !e.ativo) return null;

  const ativosDoUsuario = await prisma.loan.count({ where: { userId, status: { in: [...STATUS_ATIVOS] } } });
  const operacionais = e.units.filter((u) => STATUS_OPERACIONAIS.includes(u.status)).length;
  const emprestimos = e.loans.map((l) => ({ inicio: diaISO(l.dataInicio), fim: diaISO(l.dataFim), status: l.status }));
  const livresHoje = livresNoPeriodo(
    operacionais,
    e.loans.map((l) => ({ inicio: l.dataInicio, fim: l.dataFim, status: l.status })),
    { inicio: dia, fim: dia },
  );
  const minha = e.waitlist.find((w) => w.userId === userId);

  return {
    id: e.id,
    nome: e.nome,
    marca: e.marca,
    descricao: e.descricao,
    imagemUrl: e.imagemUrl,
    prazoMaximoDias: e.prazoMaximoDias,
    categoria: { nome: e.category.nome, slug: e.category.slug },
    checklist: e.category.checklistItems.map((i) => i.texto),
    especificacoes: lerEspecificacoes(e.especificacoes),
    patrimonios: e.units.filter((u) => u.status !== "BAIXADA").map((u) => u.patrimonio),
    operacionais,
    total: e.units.filter((u) => u.status !== "BAIXADA").length,
    livresHoje,
    emprestimos,
    ativosDoUsuario,
    hoje: diaISO(dia),
    fila: e.waitlist.length,
    minhaFila: minha ? { id: minha.id, status: minha.status, posicao: posicaoNaFila(e.waitlist, minha.id) ?? 0 } : null,
  };
}

export type DetalheEquipamento = NonNullable<Awaited<ReturnType<typeof detalheEquipamento>>>;
