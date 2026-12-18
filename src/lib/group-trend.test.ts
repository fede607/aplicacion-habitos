import { describe, expect, it } from "vitest";
import { topImprovers, weekTrend } from "./group-trend";
import type { DayStat } from "./stats";

const d = (day: string, required: number, completed: number): DayStat => ({ day, required, completed, skipped: 0, bonus: 0 });

describe("weekTrend", () => {
  it("compara con el mismo tramo de la semana anterior", () => {
    const s = [d("2026-12-07", 4, 2), d("2026-12-08", 4, 2), d("2026-12-14", 4, 3), d("2026-12-15", 4, 4)];
    const t = weekTrend(s, "2026-12-14", "2026-12-15");
    expect(t).toEqual({ current: 88, previous: 50, deltaPoints: 38 });
  });
  it("sin datos previos no inventa diferencia", () => {
    const t = weekTrend([d("2026-12-14", 4, 3)], "2026-12-14", "2026-12-15");
    expect(t.previous).toBeNull();
    expect(t.deltaPoints).toBeNull();
  });
});

describe("topImprovers", () => {
  it("ignora empates, bajadas y sin datos", () => {
    const mk = (userId: string, deltaPoints: number | null) => ({ userId, trend: { current: 0, previous: 0, deltaPoints } });
    expect(topImprovers([mk("a", 10), mk("b", 0), mk("c", -5), mk("d", null), mk("e", 30)])).toEqual([
      { userId: "e", deltaPoints: 30 },
      { userId: "a", deltaPoints: 10 },
    ]);
  });
});
