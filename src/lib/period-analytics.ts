/**
 * Analíticas por periodo (7 / 30 / 90 días / año). Lógica pura.
 * Regla de honestidad: un día SIN registros no es un día fallado. Se cuenta aparte
 * («sin datos») y el porcentaje sólo se calcula sobre los días en que sí anotaste algo.
 */
import { addDays, diffDays, type IsoDate } from "./dates";
import type { DayStat } from "./stats";

export const PERIODS = ["7", "30", "90", "365"] as const;
export type PeriodKey = (typeof PERIODS)[number];
export const PERIOD_LABELS: Record<PeriodKey, string> = { "7": "7 días", "30": "30 días", "90": "90 días", "365": "Año" };

export function parsePeriod(raw: unknown): PeriodKey {
  return typeof raw === "string" && (PERIODS as readonly string[]).includes(raw) ? (raw as PeriodKey) : "30";
}

/** Rango que termina hoy y nunca empieza antes del inicio del reto. */
export function periodRange(key: PeriodKey, today: IsoDate, arcStart: IsoDate): { from: IsoDate; to: IsoDate } {
  const raw = addDays(today, -(Number(key) - 1));
  return { from: raw < arcStart ? arcStart : raw, to: today };
}

/** Mismo número de días justo antes de `from`. */
export function previousRange(from: IsoDate, to: IsoDate): { from: IsoDate; to: IsoDate } {
  const len = diffDays(to, from) + 1;
  return { from: addDays(from, -len), to: addDays(from, -1) };
}

export type PeriodSummary = {
  days: number;
  /** Días sin hábitos obligatorios (descanso). */
  restDays: number;
  /** Días con hábitos obligatorios pero sin ningún registro: NO cuentan como fallados. */
  noDataDays: number;
  /** Días con algún registro y con hábitos obligatorios. */
  trackedDays: number;
  goodDays: number;
  /** Días registrados que no llegaron al umbral. */
  missedDays: number;
  /** % de hábitos cumplidos sólo en días registrados. null si no hay ninguno. */
  percent: number | null;
};

export function analyzePeriod(series: DayStat[], loggedDays: ReadonlySet<IsoDate>, from: IsoDate, to: IsoDate, today: IsoDate, threshold: number): PeriodSummary {
  const byDay = new Map(series.map((s) => [s.day, s]));
  let restDays = 0;
  let noDataDays = 0;
  let trackedDays = 0;
  let goodDays = 0;
  let required = 0;
  let completed = 0;
  const days = Math.max(0, diffDays(to, from) + 1);
  for (let i = 0; i < days; i++) {
    const d = addDays(from, i);
    const s = byDay.get(d);
    if (!s || s.required === 0) {
      restDays++;
      continue;
    }
    if (!loggedDays.has(d)) {
      // Hoy aún no ha terminado: no es «sin datos», es pendiente.
      if (d !== today) noDataDays++;
      continue;
    }
    trackedDays++;
    required += s.required;
    const c = Math.min(s.completed, s.required);
    completed += c;
    if ((c / s.required) * 100 >= threshold) goodDays++;
  }
  return {
    days,
    restDays,
    noDataDays,
    trackedDays,
    goodDays,
    missedDays: trackedDays - goodDays,
    percent: required > 0 ? Math.round((completed / required) * 100) : null,
  };
}

export type NumericLog = { habit_id: string; log_date: IsoDate; status: string; value: number | null };
export type NumericHabit = { id: string; name: string; tracking_type: string; unit: string; target_value: number | null };
export type NumericTotal = {
  habitId: string;
  name: string;
  unit: string;
  total: number;
  previousTotal: number;
  /** Días con un valor anotado. */
  daysLogged: number;
  average: number | null;
  daysOnTarget: number;
};

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Totales de hábitos con minutos o cantidad; sólo valores realmente anotados. */
export function numericTotals(habits: NumericHabit[], logs: NumericLog[], cur: { from: IsoDate; to: IsoDate }, prev: { from: IsoDate; to: IsoDate }): NumericTotal[] {
  const out: NumericTotal[] = [];
  for (const h of habits) {
    if (h.tracking_type === "check") continue;
    let total = 0;
    let previousTotal = 0;
    let daysLogged = 0;
    let daysOnTarget = 0;
    for (const l of logs) {
      if (l.habit_id !== h.id || l.value === null || l.status === "skipped") continue;
      if (l.log_date >= cur.from && l.log_date <= cur.to) {
        total += l.value;
        daysLogged++;
        if (h.target_value !== null && l.value >= h.target_value) daysOnTarget++;
      } else if (l.log_date >= prev.from && l.log_date <= prev.to) previousTotal += l.value;
    }
    out.push({
      habitId: h.id,
      name: h.name,
      unit: h.unit,
      total: round1(total),
      previousTotal: round1(previousTotal),
      daysLogged,
      average: daysLogged ? round1(total / daysLogged) : null,
      daysOnTarget,
    });
  }
  return out;
}
