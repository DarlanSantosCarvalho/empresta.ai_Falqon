import bcrypt from "bcryptjs";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../src/generated/prisma/client";
import type { StatusEmprestimo, StatusUnidade } from "../src/generated/prisma/enums";
import { hoje, somarDias } from "../src/lib/domain/datas";

const prisma = new PrismaClient({
  adapter: new PrismaBetterSqlite3({ url: process.env.DATABASE_URL ?? "file:./prisma/dev.db" }),
});

const H = hoje();
const d = (n: number) => somarDias(H, n);
/** Instante "no meio do dia" n dias atrás, para carimbos de data/hora. */
const instante = (n: number, hora = 13) => new Date(d(n).getTime() + hora * 3_600_000);

const CATEGORIAS = [
  {
    nome: "Notebooks",
    slug: "notebooks",
    itens: [
      "Liga e inicia normalmente",
      "Tela sem riscos ou trincas",
      "Teclado e touchpad funcionando",
      "Carcaça sem danos",
      "Carregador devolvido",
      "Contas pessoais desconectadas",
    ],
  },
  {
    nome: "Monitores",
    slug: "monitores",
    itens: ["Liga sem manchas ou pixels mortos", "Base e suporte inteiros", "Cabos devolvidos"],
  },
  {
    nome: "Celulares de teste",
    slug: "celulares",
    itens: ["Liga e carrega", "Tela e câmera sem danos", "Capa e carregador devolvidos", "Conta pessoal removida"],
  },
  {
    nome: "Câmeras",
    slug: "cameras",
    itens: ["Liga e fotografa", "Lente sem riscos", "Bateria, carregador e cartão de memória devolvidos"],
  },
  {
    nome: "Acessórios",
    slug: "acessorios",
    itens: ["Funciona normalmente", "Sem danos aparentes", "Cabos e peças completos"],
  },
] as const;

type Slug = (typeof CATEGORIAS)[number]["slug"];

const EQUIPAMENTOS: {
  chave: string;
  categoria: Slug;
  nome: string;
  marca: string;
  descricao: string;
  especificacoes: Record<string, string>;
  prazo: number;
  unidades: number;
}[] = [
  {
    chave: "macbook",
    categoria: "notebooks",
    nome: 'MacBook Pro 14" M3 Pro',
    marca: "Apple",
    descricao: "Notebook para desenvolvimento e design, com tela Liquid Retina XDR.",
    especificacoes: { Processador: "Apple M3 Pro", Memória: "18 GB RAM", Armazenamento: "512 GB SSD", Tela: '14,2"' },
    prazo: 30,
    unidades: 4,
  },
  {
    chave: "latitude",
    categoria: "notebooks",
    nome: "Dell Latitude 5440",
    marca: "Dell",
    descricao: "Notebook corporativo para uso geral e viagens.",
    especificacoes: { Processador: "Intel Core i7-1355U", Memória: "16 GB RAM", Armazenamento: "512 GB SSD", Tela: '14" Full HD' },
    prazo: 30,
    unidades: 4,
  },
  {
    chave: "thinkpad",
    categoria: "notebooks",
    nome: "ThinkPad X1 Carbon G12",
    marca: "Lenovo",
    descricao: "Ultraportátil leve para quem passa o dia em reuniões.",
    especificacoes: { Processador: "Intel Core Ultra 7", Memória: "32 GB RAM", Armazenamento: "1 TB SSD", Peso: "1,08 kg" },
    prazo: 30,
    unidades: 1,
  },
  {
    chave: "ultrasharp",
    categoria: "monitores",
    nome: 'Dell UltraSharp 27" 4K',
    marca: "Dell",
    descricao: "Monitor 4K com hub USB-C para estações de trabalho.",
    especificacoes: { Resolução: "3840 × 2160", Painel: "IPS", Conexões: "USB-C 90W, HDMI, DisplayPort" },
    prazo: 30,
    unidades: 5,
  },
  {
    chave: "lg34",
    categoria: "monitores",
    nome: 'LG UltraWide 34"',
    marca: "LG",
    descricao: "Monitor ultrawide curvo para análise de dados e edição.",
    especificacoes: { Resolução: "3440 × 1440", Painel: "IPS curvo", Conexões: "USB-C 65W, HDMI" },
    prazo: 30,
    unidades: 2,
  },
  {
    chave: "iphone",
    categoria: "celulares",
    nome: "iPhone 15 Pro",
    marca: "Apple",
    descricao: "Aparelho para testes de aplicativos iOS.",
    especificacoes: { Sistema: "iOS 18", Armazenamento: "256 GB", Tela: '6,1"' },
    prazo: 15,
    unidades: 3,
  },
  {
    chave: "galaxy",
    categoria: "celulares",
    nome: "Samsung Galaxy S24",
    marca: "Samsung",
    descricao: "Aparelho para testes de aplicativos Android.",
    especificacoes: { Sistema: "Android 15", Armazenamento: "256 GB", Tela: '6,2"' },
    prazo: 15,
    unidades: 3,
  },
  {
    chave: "sony",
    categoria: "cameras",
    nome: "Sony Alpha a6700",
    marca: "Sony",
    descricao: "Câmera mirrorless para fotos de produto e vídeos internos.",
    especificacoes: { Sensor: "APS-C 26 MP", Lente: "16-50 mm", Vídeo: "4K 60p" },
    prazo: 7,
    unidades: 2,
  },
  {
    chave: "dock",
    categoria: "acessorios",
    nome: "CalDigit TS4 Dock",
    marca: "CalDigit",
    descricao: "Dock Thunderbolt 4 com 18 portas.",
    especificacoes: { Interface: "Thunderbolt 4", Portas: "18", Carga: "98 W" },
    prazo: 30,
    unidades: 4,
  },
  {
    chave: "mxkeys",
    categoria: "acessorios",
    nome: "Kit Logitech MX Keys + MX Master 3S",
    marca: "Logitech",
    descricao: "Teclado e mouse sem fio para ergonomia no home office.",
    especificacoes: { Conexão: "Bluetooth / Logi Bolt", Layout: "ABNT2" },
    prazo: 30,
    unidades: 3,
  },
];

async function main() {
  // Limpa na ordem das dependências.
  await prisma.event.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.waitlistEntry.deleteMany();
  await prisma.loanCheck.deleteMany();
  await prisma.loan.deleteMany();
  await prisma.unit.deleteMany();
  await prisma.equipment.deleteMany();
  await prisma.checklistItem.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();

  const senhaHash = await bcrypt.hash("empresta123", 10);
  const criarUsuario = (nome: string, email: string, departamento: string, papel: "GESTOR" | "COLABORADOR" = "COLABORADOR") =>
    prisma.user.create({ data: { nome, email, departamento, papel, senhaHash } });

  const gestor = await criarUsuario("Gabriela Souza", "gestor@empresta.ai", "TI", "GESTOR");
  const ana = await criarUsuario("Ana Ribeiro", "ana@empresta.ai", "Produto");
  const bruno = await criarUsuario("Bruno Almeida", "bruno@empresta.ai", "Engenharia");
  const carla = await criarUsuario("Carla Mendes", "carla@empresta.ai", "Marketing");
  const diego = await criarUsuario("Diego Santos", "diego@empresta.ai", "Dados");

  const checklist: Record<string, string[]> = {};
  const categoriaId: Record<string, string> = {};
  for (const c of CATEGORIAS) {
    const cat = await prisma.category.create({
      data: {
        nome: c.nome,
        slug: c.slug,
        checklistItems: { create: c.itens.map((texto, ordem) => ({ texto, ordem })) },
      },
    });
    categoriaId[c.slug] = cat.id;
    checklist[c.slug] = [...c.itens];
  }

  const equip: Record<string, { id: string; categoria: Slug; unidades: string[] }> = {};
  let pat = 230;
  for (const e of EQUIPAMENTOS) {
    const criado = await prisma.equipment.create({
      data: {
        categoryId: categoriaId[e.categoria],
        nome: e.nome,
        marca: e.marca,
        descricao: e.descricao,
        especificacoes: JSON.stringify(e.especificacoes),
        prazoMaximoDias: e.prazo,
      },
    });
    const unidades: string[] = [];
    for (let i = 0; i < e.unidades; i++) {
      pat += 1;
      const u = await prisma.unit.create({
        data: {
          equipmentId: criado.id,
          patrimonio: `PAT-${String(pat).padStart(5, "0")}`,
          numeroSerie: `${e.marca.slice(0, 3).toUpperCase()}${(9137 * pat).toString(36).toUpperCase()}${i}`,
          conservacao: i === 0 ? "Novo" : "Bom",
        },
      });
      unidades.push(u.id);
    }
    equip[e.chave] = { id: criado.id, categoria: e.categoria, unidades };
  }

  // Uma unidade baixada (fora do acervo).
  pat += 1;
  await prisma.unit.create({
    data: {
      equipmentId: equip.latitude.id,
      patrimonio: `PAT-${String(pat).padStart(5, "0")}`,
      numeroSerie: "DELOLD0001",
      status: "BAIXADA",
      conservacao: "Ruim",
      observacoes: "Placa-mãe danificada; baixado do acervo.",
    },
  });

  async function evento(tipo: string, descricao: string, atorId: string, criadoEm: Date, loanId?: string, unitId?: string) {
    await prisma.event.create({ data: { tipo, descricao, atorId, criadoEm, loanId, unitId } });
  }

  async function setUnidade(unitId: string, status: StatusUnidade) {
    await prisma.unit.update({ where: { id: unitId }, data: { status } });
  }

  type Pedido = {
    user: { id: string; nome: string };
    eq: string;
    unidade?: number;
    inicio: number;
    fim: number;
    status: StatusEmprestimo;
    finalidade?: string;
    motivoRecusa?: string;
    /** índice do item de devolução não conforme + observação */
    ocorrencia?: { item: number; observacao: string };
  };

  async function emprestimo(p: Pedido) {
    const e = equip[p.eq];
    const unitId = p.unidade !== undefined ? e.unidades[p.unidade] : undefined;
    const criadoEm = instante(Math.min(p.inicio, 0) - 3, 10);
    const aprovado = ["APROVADO", "RETIRADO", "DEVOLVIDO"].includes(p.status);
    const retirado = ["RETIRADO", "DEVOLVIDO"].includes(p.status);
    const devolvido = p.status === "DEVOLVIDO";
    const retiradoEm = retirado ? instante(p.inicio, 10) : undefined;
    const devolvidoEm = devolvido ? instante(p.fim, 16) : undefined;

    const loan = await prisma.loan.create({
      data: {
        userId: p.user.id,
        equipmentId: e.id,
        unitId: aprovado ? unitId : undefined,
        dataInicio: d(p.inicio),
        dataFim: d(p.fim),
        finalidade: p.finalidade,
        status: p.status,
        motivoRecusa: p.motivoRecusa,
        aprovadoPorId: aprovado ? gestor.id : undefined,
        aprovadoEm: aprovado ? instante(Math.min(p.inicio, 0) - 2, 11) : undefined,
        retiradoEm,
        termoAceitoEm: retiradoEm,
        devolvidoEm,
        possuiOcorrencia: !!p.ocorrencia,
        criadoEm,
      },
    });
    await evento("EMPRESTIMO_SOLICITADO", `${p.user.nome} solicitou o empréstimo`, p.user.id, criadoEm, loan.id);

    if (p.status === "RECUSADO") {
      await evento("EMPRESTIMO_RECUSADO", `Pedido recusado: ${p.motivoRecusa}`, gestor.id, instante(-2, 9), loan.id);
      await prisma.notification.create({
        data: {
          userId: p.user.id,
          tipo: "PEDIDO_RECUSADO",
          titulo: "Pedido recusado",
          mensagem: `Seu pedido de ${EQUIPAMENTOS.find((x) => x.chave === p.eq)?.nome} foi recusado. Motivo: ${p.motivoRecusa}`,
          link: `/emprestimos/${loan.id}`,
          criadoEm: instante(-2, 9),
        },
      });
    }
    if (p.status === "CANCELADO") {
      await evento("EMPRESTIMO_CANCELADO", `${p.user.nome} cancelou o pedido`, p.user.id, instante(-4, 15), loan.id);
    }
    if (aprovado && unitId) {
      const quando = instante(Math.min(p.inicio, 0) - 2, 11);
      await evento("EMPRESTIMO_APROVADO", "Pedido aprovado e unidade reservada", gestor.id, quando, loan.id, unitId);
      await prisma.notification.create({
        data: {
          userId: p.user.id,
          tipo: "PEDIDO_APROVADO",
          titulo: "Pedido aprovado",
          mensagem: `Seu pedido de ${EQUIPAMENTOS.find((x) => x.chave === p.eq)?.nome} foi aprovado. Retire a partir do dia de início.`,
          link: `/emprestimos/${loan.id}`,
          lida: retirado,
          criadoEm: quando,
        },
      });
    }
    const itens = checklist[e.categoria];
    if (retirado && unitId && retiradoEm) {
      await prisma.loanCheck.createMany({
        data: itens.map((texto, ordem) => ({ loanId: loan.id, tipo: "RETIRADA" as const, texto, conforme: true, ordem })),
      });
      await evento("EMPRESTIMO_RETIRADO", "Retirada registrada com termo de responsabilidade aceito", gestor.id, retiradoEm, loan.id, unitId);
      await setUnidade(unitId, "EMPRESTADA");
    }
    if (devolvido && unitId && devolvidoEm) {
      await prisma.loanCheck.createMany({
        data: itens.map((texto, ordem) => {
          const falha = p.ocorrencia?.item === ordem;
          return {
            loanId: loan.id,
            tipo: "DEVOLUCAO" as const,
            texto,
            conforme: !falha,
            observacao: falha ? p.ocorrencia?.observacao : null,
            ordem,
          };
        }),
      });
      if (p.ocorrencia) {
        await evento("EMPRESTIMO_DEVOLVIDO", "Devolução registrada com ocorrência; unidade enviada para manutenção", gestor.id, devolvidoEm, loan.id, unitId);
        await setUnidade(unitId, "MANUTENCAO");
        await prisma.notification.create({
          data: {
            userId: p.user.id,
            tipo: "DEVOLUCAO_OCORRENCIA",
            titulo: "Devolução com ocorrência",
            mensagem: `A devolução de ${EQUIPAMENTOS.find((x) => x.chave === p.eq)?.nome} registrou não conformidade: ${p.ocorrencia.observacao}`,
            link: `/emprestimos/${loan.id}`,
            criadoEm: devolvidoEm,
          },
        });
      } else {
        await evento("EMPRESTIMO_DEVOLVIDO", "Devolução registrada sem pendências", gestor.id, devolvidoEm, loan.id, unitId);
        await setUnidade(unitId, "DISPONIVEL");
      }
    }
    return loan;
  }

  // Ana — 3 ativos (no limite)
  await emprestimo({ user: { id: ana.id, nome: ana.nome }, eq: "macbook", unidade: 0, inicio: -5, fim: 9, status: "RETIRADO", finalidade: "Projeto de redesign do app" });
  await emprestimo({ user: { id: ana.id, nome: ana.nome }, eq: "ultrasharp", unidade: 0, inicio: 0, fim: 6, status: "APROVADO", finalidade: "Revisão de layouts" });
  await emprestimo({ user: { id: ana.id, nome: ana.nome }, eq: "iphone", inicio: 3, fim: 8, status: "SOLICITADO", finalidade: "Testes da versão 3.2 no iOS" });

  // Bruno — atrasado + esgota o ThinkPad
  await emprestimo({ user: { id: bruno.id, nome: bruno.nome }, eq: "thinkpad", unidade: 0, inicio: -10, fim: 12, status: "RETIRADO", finalidade: "Viagem a clientes" });
  await emprestimo({ user: { id: bruno.id, nome: bruno.nome }, eq: "latitude", unidade: 0, inicio: -14, fim: -2, status: "RETIRADO", finalidade: "Treinamento externo" });
  await emprestimo({ user: { id: bruno.id, nome: bruno.nome }, eq: "sony", inicio: 2, fim: 5, status: "SOLICITADO", finalidade: "Fotos do evento de fim de ano" });

  // Carla — devolve hoje, ocorrência, recusado
  await emprestimo({ user: { id: carla.id, nome: carla.nome }, eq: "dock", unidade: 0, inicio: -7, fim: 0, status: "RETIRADO" });
  await emprestimo({
    user: { id: carla.id, nome: carla.nome },
    eq: "galaxy",
    unidade: 0,
    inicio: -20,
    fim: -6,
    status: "DEVOLVIDO",
    finalidade: "Campanha de lançamento",
    ocorrencia: { item: 1, observacao: "Trinca no canto inferior direito da tela." },
  });
  await emprestimo({ user: { id: carla.id, nome: carla.nome }, eq: "lg34", inicio: 1, fim: 30, status: "RECUSADO", motivoRecusa: "Período reservado para a equipe de dados." });

  // Diego — histórico limpo, cancelado, pendente e aprovado futuro
  await emprestimo({ user: { id: diego.id, nome: diego.nome }, eq: "macbook", unidade: 1, inicio: -30, fim: -16, status: "DEVOLVIDO" });
  await emprestimo({ user: { id: diego.id, nome: diego.nome }, eq: "mxkeys", inicio: 5, fim: 20, status: "CANCELADO" });
  await emprestimo({ user: { id: diego.id, nome: diego.nome }, eq: "ultrasharp", inicio: 1, fim: 10, status: "SOLICITADO", finalidade: "Dashboard de vendas" });
  await emprestimo({ user: { id: diego.id, nome: diego.nome }, eq: "sony", unidade: 1, inicio: 4, fim: 6, status: "APROVADO", finalidade: "Vídeo institucional" });

  // Lista de espera do ThinkPad (esgotado)
  await prisma.waitlistEntry.create({ data: { userId: carla.id, equipmentId: equip.thinkpad.id, criadoEm: instante(-3, 9) } });
  await prisma.waitlistEntry.create({ data: { userId: diego.id, equipmentId: equip.thinkpad.id, criadoEm: instante(-1, 14) } });

  const [u, e, l] = await Promise.all([prisma.unit.count(), prisma.equipment.count(), prisma.loan.count()]);
  console.log(`Seed concluído: ${e} equipamentos, ${u} unidades, ${l} empréstimos.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
