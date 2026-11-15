/**
 * Series y repeticiones de un entreno (lógica pura, sin base de datos).
 * Un entreno tiene ejercicios y cada ejercicio tiene series: reps y, opcionalmente, kilos.
 */

export type SetDraft = { id: string; reps: string; weight: string };
export type ExerciseDraft = { id: string; name: string; sets: SetDraft[]; /** Objetivo del plan, sólo como pista gris. */ targetReps?: string };

/** Lo que se envía al servidor: ya validado y sin identificadores de pantalla. */
export type PayloadExercise = { name: string; sets: { reps: number; weightKg: number | null }[] };

/** Fila de la tabla `workout_sets` (lo necesario para mostrar y calcular). */
export type SetRow = { exercise: string; exercise_pos: number; set_no: number; reps: number; weight_kg: number | null };

export const MAX_EXERCISES = 30;
export const MAX_SETS_PER_EXERCISE = 30;

/** "42,5" → 42.5 · "" → null · inválido → NaN. Acepta coma y punto, máximo 1 decimal y 999 kg. */
export function parseWeight(text: string): number | null {
  const t = text.trim().replace(",", ".");
  if (t === "") return null;
  if (!/^\d{1,3}(\.\d)?$/.test(t)) return Number.NaN;
  return Number(t);
}

/** "10" → 10 · "" → null · inválido (0, letras, más de 999) → NaN. */
export function parseReps(text: string): number | null {
  const t = text.trim();
  if (t === "") return null;
  if (!/^\d{1,3}$/.test(t)) return Number.NaN;
  const n = Number(t);
  return n >= 1 ? n : Number.NaN;
}

const formatKg = (kg: number) => String(kg).replace(".", ",");

/** Convierte lo escrito en pantalla en algo enviable, o explica qué falta. Las filas vacías se ignoran. */
export function buildPayload(exercises: ExerciseDraft[]): { ok: true; exercises: PayloadExercise[] } | { ok: false; error: string } {
  const out: PayloadExercise[] = [];
  for (const [i, ex] of exercises.entries()) {
    const name = ex.name.trim().replace(/\s+/g, " ");
    const sets: PayloadExercise["sets"] = [];
    for (const [j, s] of ex.sets.entries()) {
      const reps = parseReps(s.reps);
      const weightKg = parseWeight(s.weight);
      if (reps === null && weightKg === null) continue; // fila vacía
      const label = name ? `«${name}»` : `el ejercicio ${i + 1}`;
      if (reps === null) return { ok: false, error: `Faltan las repeticiones de la serie ${j + 1} de ${label}.` };
      if (Number.isNaN(reps)) return { ok: false, error: `Repeticiones no válidas en la serie ${j + 1} de ${label} (de 1 a 999).` };
      if (weightKg !== null && Number.isNaN(weightKg)) return { ok: false, error: `Kilos no válidos en la serie ${j + 1} de ${label} (ej. 42,5).` };
      sets.push({ reps, weightKg });
    }
    if (!sets.length) continue; // ejercicio sin series: no se guarda
    if (!name) return { ok: false, error: `Pon el nombre del ejercicio ${i + 1}.` };
    if (name.length > 60) return { ok: false, error: `El nombre «${name.slice(0, 20)}…» es demasiado largo (máximo 60 letras).` };
    if (sets.length > MAX_SETS_PER_EXERCISE) return { ok: false, error: `«${name}» tiene demasiadas series (máximo ${MAX_SETS_PER_EXERCISE}).` };
    out.push({ name, sets });
  }
  if (out.length > MAX_EXERCISES) return { ok: false, error: `Demasiados ejercicios (máximo ${MAX_EXERCISES}).` };
  return { ok: true, exercises: out };
}

/** Aplana los ejercicios en filas con su posición y número de serie (lo calcula el servidor, no la pantalla). */
export function flattenPayload(exercises: PayloadExercise[]): SetRow[] {
  const rows: SetRow[] = [];
  for (const [pos, ex] of exercises.entries()) {
    for (const [idx, s] of ex.sets.entries()) {
      rows.push({
        exercise: ex.name,
        exercise_pos: pos,
        set_no: idx + 1,
        reps: s.reps,
        weight_kg: s.weightKg === null ? null : Math.round(s.weightKg * 10) / 10,
      });
    }
  }
  return rows;
}

/** Filas guardadas → ejercicios editables, en el mismo orden en que se anotaron. */
export function groupRows(rows: SetRow[]): ExerciseDraft[] {
  const sorted = [...rows].sort((a, b) => a.exercise_pos - b.exercise_pos || a.set_no - b.set_no);
  const byPos = new Map<number, ExerciseDraft>();
  for (const r of sorted) {
    let ex = byPos.get(r.exercise_pos);
    if (!ex) {
      ex = { id: `e${r.exercise_pos}`, name: r.exercise, sets: [] };
      byPos.set(r.exercise_pos, ex);
    }
    ex.sets.push({ id: `s${r.exercise_pos}-${r.set_no}`, reps: String(r.reps), weight: r.weight_kg === null ? "" : formatKg(r.weight_kg) });
  }
  return [...byPos.values()];
}

export type SetsSummary = { exercises: number; sets: number; reps: number; volumeKg: number };

const exerciseKey = (name: string) => name.trim().replace(/\s+/g, " ").toLowerCase();

/** Totales: ejercicios distintos, series, repeticiones y volumen (suma de reps × kilos). */
export function summarizeRows(rows: Pick<SetRow, "exercise" | "reps" | "weight_kg">[]): SetsSummary {
  const names = new Set<string>();
  let reps = 0;
  let volume = 0;
  for (const r of rows) {
    names.add(exerciseKey(r.exercise));
    reps += r.reps;
    volume += r.reps * (r.weight_kg ?? 0);
  }
  return { exercises: names.size, sets: rows.length, reps, volumeKg: Math.round(volume * 10) / 10 };
}

/** Totales en directo mientras se escribe: lo que aún no es válido simplemente no cuenta. */
export function summarizeDrafts(exercises: ExerciseDraft[]): SetsSummary {
  const rows: Pick<SetRow, "exercise" | "reps" | "weight_kg">[] = [];
  for (const ex of exercises) {
    for (const s of ex.sets) {
      const reps = parseReps(s.reps);
      if (reps === null || Number.isNaN(reps)) continue;
      const w = parseWeight(s.weight);
      rows.push({ exercise: ex.name || `#${ex.id}`, reps, weight_kg: w === null || Number.isNaN(w) ? null : w });
    }
  }
  return summarizeRows(rows);
}

/** "3×10 · 40 kg / 1×8 · 45 kg": las series seguidas e iguales se agrupan. */
export function describeSets(sets: { reps: number; weight_kg: number | null }[]): string {
  const parts: string[] = [];
  let i = 0;
  while (i < sets.length) {
    let n = 1;
    while (i + n < sets.length && sets[i + n].reps === sets[i].reps && sets[i + n].weight_kg === sets[i].weight_kg) n++;
    const kg = sets[i].weight_kg;
    parts.push(`${n}×${sets[i].reps}${kg === null ? "" : ` · ${formatKg(kg)} kg`}`);
    i += n;
  }
  return parts.join(" / ");
}

export type HistoryRow = SetRow & { workout_id: string };

/**
 * Para cada ejercicio: lo que hiciste la última vez (en un entreno anterior o del mismo día, nunca el actual).
 * Clave: nombre en minúsculas y sin espacios de más, así «Sentadilla» y «sentadilla » coinciden.
 */
export function lastTimeByExercise(
  history: HistoryRow[],
  dates: Record<string, string>,
  currentWorkoutId: string,
  currentDate: string,
): Record<string, { date: string; text: string }> {
  const byExercise = new Map<string, Map<string, HistoryRow[]>>();
  for (const r of history) {
    const date = dates[r.workout_id];
    if (!date || r.workout_id === currentWorkoutId || date > currentDate) continue;
    const key = exerciseKey(r.exercise);
    const workouts = byExercise.get(key) ?? new Map<string, HistoryRow[]>();
    const list = workouts.get(r.workout_id) ?? [];
    list.push(r);
    workouts.set(r.workout_id, list);
    byExercise.set(key, workouts);
  }
  const out: Record<string, { date: string; text: string }> = {};
  for (const [key, workouts] of byExercise) {
    let best: { id: string; date: string } | null = null;
    for (const id of workouts.keys()) {
      const date = dates[id];
      if (!best || date > best.date || (date === best.date && id > best.id)) best = { id, date };
    }
    if (!best) continue;
    const sets = [...(workouts.get(best.id) ?? [])].sort((a, b) => a.set_no - b.set_no);
    out[key] = { date: best.date, text: describeSets(sets) };
  }
  return out;
}

export const exerciseLookupKey = exerciseKey;

/** Nombres usados antes (para autocompletar), sin repetir, los más recientes primero. */
export function exerciseNames(history: Pick<SetRow, "exercise">[], limit = 60): string[] {
  const seen = new Map<string, string>();
  for (const r of history) {
    const key = exerciseKey(r.exercise);
    if (!seen.has(key)) seen.set(key, r.exercise.trim().replace(/\s+/g, " "));
    if (seen.size >= limit) break;
  }
  return [...seen.values()];
}

/** Ejercicios del plan de hoy → filas vacías listas para rellenar (el objetivo sólo se muestra en gris). */
export function planToDrafts(plan: { name: string; sets: number; reps: string }[], startId = 0): ExerciseDraft[] {
  return plan.slice(0, MAX_EXERCISES).map((p, i) => ({
    id: `p${startId + i}`,
    name: p.name,
    targetReps: p.reps,
    sets: Array.from({ length: Math.max(1, Math.min(MAX_SETS_PER_EXERCISE, p.sets)) }, (_, j) => ({ id: `p${startId + i}-${j}`, reps: "", weight: "" })),
  }));
}
