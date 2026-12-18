import { describe, expect, it } from "vitest";
import { buildProgress, estimate1rm, personalBest } from "./exercise-progress";

describe("estimate1rm", () => {
  it("Epley y límites", () => {
    expect(estimate1rm(100, 5)).toBe(116.7);
    expect(estimate1rm(100, 13)).toBeNull();
    expect(estimate1rm(0, 5)).toBeNull();
  });
});

describe("buildProgress", () => {
  const sets = [
    { exercise: "Press banca", reps: 8, weight_kg: 60, workout_date: "2026-03-01" },
    { exercise: "press  banca ", reps: 6, weight_kg: 70, workout_date: "2026-03-01" },
    { exercise: "Press banca", reps: 5, weight_kg: 75, workout_date: "2026-03-08" },
    { exercise: "Flexiones", reps: 20, weight_kg: null, workout_date: "2026-03-08" },
  ];
  it("agrupa por ejercicio (sin distinguir mayúsculas ni espacios) y por día", () => {
    const p = buildProgress(sets);
    const bench = p.find((x) => x.key === "press banca")!;
    expect(bench.sessions.map((s) => s.date)).toEqual(["2026-03-01", "2026-03-08"]);
    expect(bench.sessions[0].sets).toBe(2);
    expect(bench.sessions[0].volume).toBe(8 * 60 + 6 * 70);
    expect(personalBest(bench.sessions, "e1rm")).toBe("2026-03-08");
  });
  it("sin kilos no inventa 1RM", () => {
    const push = buildProgress(sets).find((x) => x.key === "flexiones")!;
    expect(push.hasWeight).toBe(false);
    expect(push.sessions[0].e1rm).toBeNull();
    expect(personalBest(push.sessions, "topReps")).toBe("2026-03-08");
  });
});
