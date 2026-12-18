import { describe, expect, it } from "vitest";
import { weeklyBalance } from "./training-balance";

describe("weeklyBalance", () => {
  it("equilibrio normal", () => {
    const b = weeklyBalance(["2026-03-02", "2026-03-04", "2026-03-06"], "2026-03-08");
    expect(b.tone).toBe("ok");
    expect(b.activeDays).toBe(3);
    expect(b.restDays).toBe(4);
  });
  it("muchos días seguidos sugiere descansar, sin culpa", () => {
    const days = ["2026-03-03", "2026-03-04", "2026-03-05", "2026-03-06", "2026-03-07", "2026-03-08"];
    const b = weeklyBalance(days, "2026-03-08");
    expect(b.tone).toBe("rest");
    expect(b.streakDays).toBe(6);
  });
  it("semana vacía: tono amable", () => {
    expect(weeklyBalance([], "2026-03-08").tone).toBe("gentle");
  });
  it("varias sesiones el mismo día cuentan una vez como día activo", () => {
    const b = weeklyBalance(["2026-03-08", "2026-03-08"], "2026-03-08");
    expect(b.sessions).toBe(2);
    expect(b.activeDays).toBe(1);
  });
});
