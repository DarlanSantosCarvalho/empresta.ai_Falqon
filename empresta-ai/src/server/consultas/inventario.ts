import { prisma } from "@/server/db";
import { lerEspecificacoes } from "./catalogo";

export async function listarInventario() {
  const [equipamentos, categorias] = await Promise.all([
    prisma.equipment.findMany({
      orderBy: [{ category: { nome: "asc" } }, { nome: "asc" }],
      include: { category: { select: { id: true, nome: true, slug: true } }, units: { orderBy: { patrimonio: "asc" } } },
    }),
    prisma.category.findMany({ orderBy: { nome: "asc" }, select: { id: true, nome: true } }),
  ]);
  return {
    categorias,
    equipamentos: equipamentos.map((e) => {
      const conta = (s: string) => e.units.filter((u) => u.status === s).length;
      return {
        id: e.id,
        nome: e.nome,
        marca: e.marca,
        descricao: e.descricao,
        imagemUrl: e.imagemUrl,
        prazoMaximoDias: e.prazoMaximoDias,
        ativo: e.ativo,
        categoria: e.category,
        especificacoes: lerEspecificacoes(e.especificacoes),
        total: e.units.filter((u) => u.status !== "BAIXADA").length,
        disponiveis: conta("DISPONIVEL"),
        emprestadas: conta("EMPRESTADA"),
        manutencao: conta("MANUTENCAO"),
        baixadas: conta("BAIXADA"),
        unidades: e.units.map((u) => ({ id: u.id, patrimonio: u.patrimonio, numeroSerie: u.numeroSerie, status: u.status, conservacao: u.conservacao, observacoes: u.observacoes })),
      };
    }),
  };
}

export type EquipamentoInventario = Awaited<ReturnType<typeof listarInventario>>["equipamentos"][number];

export async function historicoUnidade(id: string) {
  return prisma.unit.findUnique({
    where: { id },
    include: {
      equipment: { select: { id: true, nome: true, imagemUrl: true, category: { select: { slug: true, nome: true } } } },
      events: {
        orderBy: { criadoEm: "desc" },
        include: {
          ator: { select: { nome: true } },
          loan: { select: { id: true, user: { select: { nome: true } }, checks: { orderBy: { ordem: "asc" } } } },
        },
      },
    },
  });
}
