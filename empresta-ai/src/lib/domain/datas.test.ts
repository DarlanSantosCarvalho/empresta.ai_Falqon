import { describe, expect, it } from "vitest";
import { diferencaEmDias, formatarDia, hoje, parseDia, somarDias } from "./datas";

describe("datas", () => {
  it("interpreta dia ISO e rejeita datas inexistentes", () => {
    expect(parseDia("2026-12-09")?.toISOString()).toBe("2026-12-09T00:00:00.000Z");
    expect(parseDia("2026-02-30")).toBeNull();
    expect(parseDia("09/12/2026")).toBeNull();
  });

  it("calcula hoje no fuso America/Bahia", () => {
    // 02:00 UTC de 10/12 ainda é 23:00 de 09/12 na Bahia (UTC−3)
    expect(hoje(new Date("2026-12-10T02:00:00Z")).toISOString()).toBe("2026-12-09T00:00:00.000Z");
    expect(hoje(new Date("2026-12-10T03:00:00Z")).toISOString()).toBe("2026-12-10T00:00:00.000Z");
  });

  it("soma e subtrai dias de calendário", () => {
    const d = parseDia("2026-12-30")!;
    expect(formatarDia(somarDias(d, 3))).toBe("02 jan. 2027");
    expect(diferencaEmDias(parseDia("2027-01-02")!, d)).toBe(3);
  });

  it("formata no padrão 09 dez. 2026", () => {
    expect(formatarDia(parseDia("2026-12-09")!)).toBe("09 dez. 2026");
  });
});
