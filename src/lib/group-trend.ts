/** Mejora respecto a uno mismo: competir contra tu semana anterior, no contra los demás. Lógica pura. */
import { addDays, type IsoDate } from "./dates";
import { summarize, type DayStat } from "./stats";

export type WeekTrend = { current: number | null; previous: number | null; deltaPoints: number | null };

/** Esta semana (hasta hoy) frente al mismo tramo de la semana anterior. Sin datos en alguna → sin diferencia. */
export function weekTrend(series: DayStat[], weekStart: IsoDate, today: IsoDate): WeekTrend {
  const current = summarize(series, weekStart, today).percent;
  const previous = summarize(series, addDays(weekStart, -7), addDays(today, -7)).percent;
  return { current, previous, deltaPoints: current !== null && previous !== null ? current - previous : null };
}

export type Improver = { userId: string; deltaPoints: number };

/** Quienes más han mejorado (sólo mejoras reales, >0), de mayor a menor. */
export function topImprovers(items: { userId: string; trend: WeekTrend }[], limit = 3): Improver[] {
  return items
    .flatMap((i) => (i.trend.deltaPoints !== null && i.trend.deltaPoints > 0 ? [{ userId: i.userId, deltaPoints: i.trend.deltaPoints }] : []))
    .sort((a, b) => b.deltaPoints - a.deltaPoints)
    .slice(0, limit);
}
