/** Evolución por ejercicio a partir de series reales (nunca datos inventados). Lógica pura. */
export type ProgressSet = { exercise: string; reps: number; weight_kg: number | null; workout_date: string };

export type SessionPoint = {
  date: string;
  /** Mejor serie estimada a 1 repetición máxima (Epley), sólo con kilos. */
  e1rm: number | null;
  topWeight: number | null;
  topReps: number;
  volume: number;
  sets: number;
};

export type ExerciseProgress = { name: string; key: string; sessions: SessionPoint[]; hasWeight: boolean };

const key = (n: string) => n.trim().replace(/\s+/g, " ").toLowerCase();

/** Epley: kg × (1 + reps/30). Por encima de 12 reps deja de ser fiable, así que no se estima. */
export function estimate1rm(weightKg: number, reps: number): number | null {
  if (weightKg <= 0 || reps < 1 || reps > 12) return null;
  return Math.round(weightKg * (1 + reps / 30) * 10) / 10;
}

export function buildProgress(sets: ProgressSet[]): ExerciseProgress[] {
  const byEx = new Map<string, { name: string; days: Map<string, ProgressSet[]> }>();
  for (const s of sets) {
    const k = key(s.exercise);
    const ex = byEx.get(k) ?? { name: s.exercise.trim().replace(/\s+/g, " "), days: new Map() };
    ex.days.set(s.workout_date, [...(ex.days.get(s.workout_date) ?? []), s]);
    byEx.set(k, ex);
  }
  const out: ExerciseProgress[] = [];
  for (const [k, ex] of byEx) {
    const sessions: SessionPoint[] = [...ex.days.entries()]
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([date, list]) => {
        let e1rm: number | null = null;
        let topWeight: number | null = null;
        let topReps = 0;
        let volume = 0;
        for (const s of list) {
          volume += s.reps * (s.weight_kg ?? 0);
          topReps = Math.max(topReps, s.reps);
          if (s.weight_kg !== null) {
            topWeight = Math.max(topWeight ?? 0, s.weight_kg);
            const e = estimate1rm(s.weight_kg, s.reps);
            if (e !== null) e1rm = Math.max(e1rm ?? 0, e);
          }
        }
        return { date, e1rm, topWeight, topReps, volume: Math.round(volume * 10) / 10, sets: list.length };
      });
    out.push({ name: ex.name, key: k, sessions, hasWeight: sessions.some((x) => x.topWeight !== null && x.topWeight > 0) });
  }
  // Primero los que más has hecho.
  return out.sort((a, b) => b.sessions.length - a.sessions.length || a.name.localeCompare(b.name, "es"));
}

/** Sesión con el mejor valor de la métrica (récord personal). */
export function personalBest(sessions: SessionPoint[], metric: "e1rm" | "topReps"): string | null {
  let best: SessionPoint | null = null;
  for (const s of sessions) {
    const v = s[metric];
    if (v === null) continue;
    const bv = best ? best[metric] : null;
    if (best === null || (bv !== null && v > bv)) best = s;
  }
  return best ? best.date : null;
}
