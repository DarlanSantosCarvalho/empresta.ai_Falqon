/**
 * Integração dos services com um SQLite temporário (mesmas migrations do app).
 */
import { mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { hoje, somarDias } from "@/lib/domain";

const dir = mkdtempSync(path.join(tmpdir(), "empresta-"));
const arquivo = path.join(dir, "test.db");
const migrations = path.resolve("prisma/migrations");
const sqlite = new DatabaseSync(arquivo);
for (const m of readdirSync(migrations).filter((x) => !x.endsWith(".toml")).sort()) {
  sqlite.exec(readFileSync(path.join(migrations, m, "migration.sql"), "utf8"));
}
sqlite.close();
process.env.DATABASE_URL = `file:${arquivo}`;

const { prisma } = await import("@/server/db");
const svc = await import("./emprestimos");
const fila = await import("./fila");
const inventario = await import("./inventario");

const H = hoje();
const d = (n: number) => somarDias(H, n);
let gestor: string, ana: string, bruno: string, carla: string, equip: string, u1: string, u2: string, itens: string[];

beforeAll(async () => {
  const mk = (email: string, papel: "GESTOR" | "COLABORADOR" = "COLABORADOR") =>
    prisma.user.create({ data: { nome: email, email, senhaHash: "x", departamento: "T", papel } });
  gestor = (await mk("g@t", "GESTOR")).id;
  ana = (await mk("a@t")).id;
  bruno = (await mk("b@t")).id;
  carla = (await mk("c@t")).id;
  const cat = await prisma.category.create({
    data: { nome: "Notebooks", slug: "nb", checklistItems: { create: [{ texto: "Liga", ordem: 0 }, { texto: "Tela ok", ordem: 1 }] } },
    include: { checklistItems: { orderBy: { ordem: "asc" } } },
  });
  itens = cat.checklistItems.map((i) => i.id);
  const e = await prisma.equipment.create({ data: { categoryId: cat.id, nome: "Note", marca: "X", descricao: "", prazoMaximoDias: 10 } });
  equip = e.id;
});

beforeEach(async () => {
  await prisma.event.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.waitlistEntry.deleteMany();
  await prisma.loanCheck.deleteMany();
  await prisma.loan.deleteMany();
  await prisma.unit.deleteMany();
  u1 = (await prisma.unit.create({ data: { equipmentId: equip, patrimonio: "PAT-1", numeroSerie: "S1" } })).id;
  u2 = (await prisma.unit.create({ data: { equipmentId: equip, patrimonio: "PAT-2", numeroSerie: "S2" } })).id;
});

const pedir = (user: string, a: number, b: number) => svc.criarPedido(user, { equipmentId: equip, inicio: d(a), fim: d(b) });

describe("criarPedido", () => {
  it("bloqueia no servidor data passada, prazo excedido e limite de 3", async () => {
    await expect(pedir(ana, -1, 2)).rejects.toMatchObject({ codigo: "DATA_PASSADA" });
    await expect(pedir(ana, 0, 10)).rejects.toMatchObject({ codigo: "PRAZO_EXCEDIDO" });
    await prisma.unit.createMany({ data: [3, 4, 5].map((n) => ({ equipmentId: equip, patrimonio: `PAT-${n}`, numeroSerie: `S${n}` })) });
    await pedir(ana, 0, 1);
    await pedir(ana, 2, 3);
    await pedir(ana, 4, 5);
    await expect(pedir(ana, 6, 7)).rejects.toMatchObject({ codigo: "LIMITE_ATINGIDO" });
  });

  it("pedidos pendentes consomem capacidade", async () => {
    await pedir(ana, 1, 3);
    await pedir(bruno, 2, 4);
    await expect(pedir(carla, 3, 3)).rejects.toMatchObject({ codigo: "SEM_DISPONIBILIDADE" });
  });

  it("pedidos simultâneos não ultrapassam a capacidade", async () => {
    const r = await Promise.allSettled([pedir(ana, 1, 2), pedir(bruno, 1, 2), pedir(carla, 1, 2)]);
    expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(2);
  });
});

describe("aprovarPedido (R5)", () => {
  it("é impossível aprovar duas reservas sobrepostas para a mesma unidade, mesmo em paralelo", async () => {
    const a = await pedir(ana, 1, 3);
    const b = await pedir(bruno, 2, 4);
    const r = await Promise.allSettled([svc.aprovarPedido(gestor, a.id, u1), svc.aprovarPedido(gestor, b.id, u1)]);
    expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(1);
    expect(r.find((x) => x.status === "rejected")).toMatchObject({ reason: { codigo: "UNIDADE_INDISPONIVEL" } });
    expect(await prisma.loan.count({ where: { unitId: u1, status: "APROVADO" } })).toBe(1);
  });

  it("não aprova o mesmo pedido duas vezes em paralelo", async () => {
    const a = await pedir(ana, 1, 3);
    const r = await Promise.allSettled([svc.aprovarPedido(gestor, a.id), svc.aprovarPedido(gestor, a.id)]);
    expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(1);
  });

  it("sugere a primeira unidade livre, grava evento e notifica", async () => {
    const a = await pedir(ana, 1, 3);
    const b = await pedir(bruno, 3, 5);
    expect((await svc.aprovarPedido(gestor, a.id)).unitId).toBe(u1);
    expect((await svc.aprovarPedido(gestor, b.id)).unitId).toBe(u2);
    expect(await prisma.event.count({ where: { tipo: "EMPRESTIMO_APROVADO" } })).toBe(2);
    expect(await prisma.notification.count({ where: { userId: ana, tipo: "PEDIDO_APROVADO" } })).toBe(1);
  });
});

describe("retirada, devolução e fila", () => {
  async function retirado(user = ana) {
    const l = await pedir(user, 0, 2);
    await svc.aprovarPedido(gestor, l.id, u1);
    await svc.registrarRetirada(gestor, l.id, itens.map((itemId) => ({ itemId, conforme: true })), true);
    return l;
  }

  it("retirada exige termo e checklist completo", async () => {
    const l = await pedir(ana, 0, 2);
    await svc.aprovarPedido(gestor, l.id, u1);
    await expect(svc.registrarRetirada(gestor, l.id, itens.map((itemId) => ({ itemId, conforme: true })), false)).rejects.toMatchObject({ codigo: "TERMO_NAO_ACEITO" });
    await expect(svc.registrarRetirada(gestor, l.id, [{ itemId: itens[0], conforme: true }], true)).rejects.toMatchObject({ codigo: "CHECKLIST_INCOMPLETO" });
    await svc.registrarRetirada(gestor, l.id, itens.map((itemId) => ({ itemId, conforme: true })), true);
    expect((await prisma.unit.findUniqueOrThrow({ where: { id: u1 } })).status).toBe("EMPRESTADA");
    expect(await prisma.loanCheck.count({ where: { loanId: l.id, tipo: "RETIRADA" } })).toBe(2);
  });

  it("devolução não conclui sem respostas e observação nas não conformidades", async () => {
    const l = await retirado();
    await expect(svc.registrarDevolucao(gestor, l.id, [{ itemId: itens[0], conforme: true }])).rejects.toMatchObject({ codigo: "CHECKLIST_INCOMPLETO" });
    await expect(
      svc.registrarDevolucao(gestor, l.id, [{ itemId: itens[0], conforme: true }, { itemId: itens[1], conforme: false, observacao: " " }]),
    ).rejects.toMatchObject({ codigo: "OBSERVACAO_OBRIGATORIA" });
    expect((await prisma.loan.findUniqueOrThrow({ where: { id: l.id } })).status).toBe("RETIRADO");
  });

  it("não conformidade manda a unidade para manutenção e notifica o colaborador", async () => {
    const l = await retirado();
    const r = await svc.registrarDevolucao(gestor, l.id, [{ itemId: itens[0], conforme: true }, { itemId: itens[1], conforme: false, observacao: "Trinca" }]);
    expect(r.comOcorrencia).toBe(true);
    expect((await prisma.unit.findUniqueOrThrow({ where: { id: u1 } })).status).toBe("MANUTENCAO");
    expect((await prisma.loan.findUniqueOrThrow({ where: { id: l.id } })).possuiOcorrencia).toBe(true);
    expect(await prisma.notification.count({ where: { userId: ana, tipo: "DEVOLUCAO_OCORRENCIA" } })).toBe(1);
  });

  it("unidade liberada avisa o primeiro da fila, e o pedido dele o marca como atendido", async () => {
    const l = await retirado();
    await prisma.unit.update({ where: { id: u2 }, data: { status: "MANUTENCAO" } });
    const e1 = await fila.entrarNaFila(bruno, equip, new Date(Date.now() - 1000));
    const e2 = await fila.entrarNaFila(carla, equip);
    await expect(fila.entrarNaFila(bruno, equip)).rejects.toMatchObject({ codigo: "JA_NA_FILA" });

    await svc.registrarDevolucao(gestor, l.id, itens.map((itemId) => ({ itemId, conforme: true })));
    expect((await prisma.waitlistEntry.findUniqueOrThrow({ where: { id: e1.id } })).status).toBe("AVISADO");
    expect((await prisma.waitlistEntry.findUniqueOrThrow({ where: { id: e2.id } })).status).toBe("AGUARDANDO");
    expect(await prisma.notification.count({ where: { userId: bruno, tipo: "FILA_SUA_VEZ" } })).toBe(1);

    await pedir(bruno, 3, 4);
    expect((await prisma.waitlistEntry.findUniqueOrThrow({ where: { id: e1.id } })).status).toBe("ATENDIDO");

    // Fim de manutenção libera outra unidade: avisa a próxima.
    await inventario.concluirManutencao(gestor, u2);
    expect((await prisma.waitlistEntry.findUniqueOrThrow({ where: { id: e2.id } })).status).toBe("AVISADO");
  });

  it("cancelamento só pelo próprio colaborador e antes da retirada", async () => {
    const l = await pedir(ana, 1, 2);
    await expect(svc.cancelarPedido(bruno, l.id)).rejects.toMatchObject({ codigo: "NAO_AUTORIZADO" });
    await svc.cancelarPedido(ana, l.id);
    await expect(svc.cancelarPedido(ana, l.id)).rejects.toMatchObject({ codigo: "TRANSICAO_INVALIDA" });
    const r = await retirado(bruno);
    await expect(svc.cancelarPedido(bruno, r.id)).rejects.toMatchObject({ codigo: "TRANSICAO_INVALIDA" });
  });

  it("recusa exige motivo e grava evento", async () => {
    const l = await pedir(ana, 1, 2);
    await expect(svc.recusarPedido(gestor, l.id, "  ")).rejects.toMatchObject({ codigo: "MOTIVO_OBRIGATORIO" });
    await svc.recusarPedido(gestor, l.id, "Sem estoque");
    expect(await prisma.event.count({ where: { loanId: l.id, tipo: "EMPRESTIMO_RECUSADO" } })).toBe(1);
  });

  it("lembrete de atraso só uma vez por dia", async () => {
    const l = await retirado();
    await prisma.loan.update({ where: { id: l.id }, data: { dataInicio: d(-5), dataFim: d(-1) } });
    await svc.enviarLembreteAtraso(gestor, l.id);
    await expect(svc.enviarLembreteAtraso(gestor, l.id)).rejects.toMatchObject({ codigo: "LEMBRETE_JA_ENVIADO" });
  });
});
