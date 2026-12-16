import { describe, expect, it } from "vitest";
import { lifeAreaScores } from "./life-areas";
import type { HabitLogStatus } from "./database.types";

const base = { frequency: "daily" as const, weekdays: [], weekly_target: null, is_optional: false, is_active: true, starts_on: "2026-01-01" };

describe("lifeAreaScores", () => {
  it("calcula % por área y excluye los días 'no aplica'", () => {
    const logs = new Map<string, Map<string, HabitLogStatus>>([
      ["a", new Map<string, HabitLogStatus>([["2026-03-01", "done"], ["2026-03-02", "missed"], ["2026-03-03", "skipped"]])],
    ]);
    const r = lifeAreaScores([{ ...base, id: "a", category: "physical" }, { ...base, id: "b", category: "mental" }], logs, "2026-03-01", "2026-03-03");
    expect(r.find((x) => x.category === "physical")?.percent).toBe(50);
    expect(r.find((x) => x.category === "mental")?.percent).toBe(0);
  });
  it("sin hábitos no devuelve áreas", () => {
    expect(lifeAreaScores([], new Map(), "2026-03-01", "2026-03-03")).toEqual([]);
  });
});
