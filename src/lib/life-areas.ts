import { eachDay, type IsoDate } from "./dates";
import { isRequiredOn, type ScheduleHabit } from "./stats";
import type { HabitCategory, HabitLogStatus } from "./database.types";

export const AREA_LABELS: Record<HabitCategory, string> = {
  physical: "Cuerpo",
  mental: "Mente",
  productivity: "Foco",
  health: "Salud",
  other: "Otros",
};

export type AreaScore = { category: HabitCategory; label: string; percent: number | null; required: number };

type AreaHabit = ScheduleHabit & { id: string; category: HabitCategory };

/**
 * % cumplido por área de vida en una ventana de días. Sólo cuentan hábitos obligatorios;
 * «no aplica» (skipped) sale del denominador, igual que en el % diario.
 */
export function lifeAreaScores(
  habits: AreaHabit[],
  logs: Map<string, Map<IsoDate, HabitLogStatus>>,
  from: IsoDate,
  to: IsoDate,
): AreaScore[] {
  const days = from > to ? [] : eachDay(from, to);
  const acc = new Map<HabitCategory, { req: number; done: number }>();
  for (const h of habits) {
    const entry = acc.get(h.category) ?? { req: 0, done: 0 };
    const hl = logs.get(h.id);
    for (const d of days) {
      if (!isRequiredOn(h, d)) continue;
      const s = hl?.get(d);
      if (s === "skipped") continue;
      entry.req += 1;
      if (s === "done") entry.done += 1;
    }
    acc.set(h.category, entry);
  }
  return (Object.keys(AREA_LABELS) as HabitCategory[])
    .filter((c) => acc.has(c))
    .map((c) => {
      const { req, done } = acc.get(c)!;
      return { category: c, label: AREA_LABELS[c], percent: req > 0 ? Math.round((done / req) * 100) : null, required: req };
    });
}
