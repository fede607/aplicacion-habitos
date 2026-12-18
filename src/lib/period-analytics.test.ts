import { describe, expect, it } from "vitest";
import { analyzePeriod, numericTotals, parsePeriod, periodRange, previousRange } from "./period-analytics";
import type { DayStat } from "./stats";

const s = (day: string, required: number, completed: number): DayStat => ({ day, required, completed, skipped: 0, bonus: 0 });

describe("parsePeriod / rangos", () => {
  it("valida el periodo y usa 30 por defecto", () => {
    expect(parsePeriod("7")).toBe("7");
    expect(parsePeriod("999")).toBe("30");
    expect(parsePeriod(undefined)).toBe("30");
  });
  it("el rango no empieza antes del reto", () => {
    expect(periodRange("30", "2026-12-18", "2026-12-10")).toEqual({ from: "2026-12-10", to: "2026-12-18" });
    expect(periodRange("7", "2026-12-18", "2026-01-01")).toEqual({ from: "2026-12-12", to: "2026-12-18" });
  });
  it("periodo anterior de la misma longitud", () => {
    expect(previousRange("2026-12-12", "2026-12-18")).toEqual({ from: "2026-12-05", to: "2026-12-11" });
  });
});

describe("analyzePeriod", () => {
  const series = [s("2026-12-14", 4, 4), s("2026-12-15", 4, 1), s("2026-12-16", 4, 0), s("2026-12-17", 0, 0), s("2026-12-18", 4, 0)];
  it("separa días sin datos de días fallados", () => {
    const logged = new Set(["2026-12-14", "2026-12-15"]);
    const r = analyzePeriod(series, logged, "2026-12-14", "2026-12-18", "2026-12-18", 70);
    expect(r.trackedDays).toBe(2);
    expect(r.goodDays).toBe(1);
    expect(r.missedDays).toBe(1);
    expect(r.noDataDays).toBe(1); // el 16, sin registros; hoy queda pendiente
    expect(r.restDays).toBe(1);
    expect(r.percent).toBe(63); // 5/8 sólo de los días registrados
  });
  it("sin registros no hay porcentaje inventado", () => {
    const r = analyzePeriod(series, new Set(), "2026-12-14", "2026-12-18", "2026-12-18", 70);
    expect(r.percent).toBeNull();
    expect(r.trackedDays).toBe(0);
  });
});

describe("numericTotals", () => {
  const h = [
    { id: "a", name: "Lectura", tracking_type: "duration", unit: "min", target_value: 30 },
    { id: "b", name: "Check", tracking_type: "check", unit: "", target_value: null },
  ];
  it("suma sólo valores anotados y compara con el periodo anterior", () => {
    const logs = [
      { habit_id: "a", log_date: "2026-12-17", status: "done", value: 30 },
      { habit_id: "a", log_date: "2026-12-18", status: "missed", value: 10 },
      { habit_id: "a", log_date: "2026-12-10", status: "done", value: 20 },
      { habit_id: "a", log_date: "2026-12-16", status: "skipped", value: null },
      { habit_id: "b", log_date: "2026-12-18", status: "done", value: null },
    ];
    const r = numericTotals(h, logs, { from: "2026-12-12", to: "2026-12-18" }, { from: "2026-12-05", to: "2026-12-11" });
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ total: 40, previousTotal: 20, daysLogged: 2, average: 20, daysOnTarget: 1 });
  });
});
