import { describe, expect, it } from "vitest";
import { CATALOG_SOURCE, EXERCISE_CATALOG, catalogExerciseNames } from "./catalog";

describe("biblioteca de ejercicios", () => {
  it("tiene los grupos musculares principales, cada uno con ejercicios y técnica", () => {
    expect(EXERCISE_CATALOG.map((g) => g.id)).toEqual(["pecho", "espalda", "hombros", "biceps", "triceps", "cuadriceps", "gluteos", "isquios", "gemelos", "abdomen"]);
    for (const g of EXERCISE_CATALOG) {
      expect(g.exercises.length).toBeGreaterThan(0);
      for (const e of g.exercises) expect(e.tips.length).toBeGreaterThan(0);
    }
  });

  it("los grupos del vídeo traen sus 3 mejores", () => {
    for (const g of EXERCISE_CATALOG.filter((x) => x.fromVideo)) expect(g.exercises).toHaveLength(3);
  });

  it("los nombres no se repiten y caben al anotar series (máx. 60)", () => {
    const names = catalogExerciseNames();
    expect(new Set(names.map((n) => n.toLowerCase())).size).toBe(names.length);
    for (const n of names) expect(n.length).toBeLessThanOrEqual(60);
  });

  it("cita la fuente", () => {
    expect(CATALOG_SOURCE.url).toMatch(/^https:\/\/www\.youtube\.com\/watch\?v=/);
  });
});
