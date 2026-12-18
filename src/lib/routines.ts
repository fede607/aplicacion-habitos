/** Rutinas propias: un ejercicio por línea («Press banca 4x8-10»). Lógica pura. */
export type RoutineExercise = { name: string; sets: number; reps: string };

export const MAX_ROUTINE_EXERCISES = 30;

const LINE = /^(.+?)\s+(\d{1,2})\s*[x×]\s*(\d{1,3}(?:\s*-\s*\d{1,3})?)$/i;

/** Texto → ejercicios. Sin «4x8» se asume 3 series de 10. Devuelve el error de la primera línea no válida. */
export function parseRoutineText(text: string): { ok: true; exercises: RoutineExercise[] } | { ok: false; error: string } {
  const exercises: RoutineExercise[] = [];
  for (const [i, raw] of text.split("\n").entries()) {
    const line = raw.trim().replace(/\s+/g, " ");
    if (!line) continue;
    const m = LINE.exec(line);
    const ex: RoutineExercise = m
      ? { name: m[1].trim(), sets: Number(m[2]), reps: m[3].replace(/\s+/g, "") }
      : { name: line, sets: 3, reps: "10" };
    if (ex.name.length > 60) return { ok: false, error: `Línea ${i + 1}: el nombre es demasiado largo (máximo 60 letras).` };
    if (ex.sets < 1 || ex.sets > 30) return { ok: false, error: `Línea ${i + 1}: de 1 a 30 series.` };
    exercises.push(ex);
  }
  if (exercises.length === 0) return { ok: false, error: "Añade al menos un ejercicio." };
  if (exercises.length > MAX_ROUTINE_EXERCISES) return { ok: false, error: `Máximo ${MAX_ROUTINE_EXERCISES} ejercicios.` };
  return { ok: true, exercises };
}

export function routineToText(exercises: RoutineExercise[]): string {
  return exercises.map((e) => `${e.name} ${e.sets}x${e.reps}`).join("\n");
}

/** Lo que guarda la BD (jsonb) puede venir de cualquier sitio: se normaliza sin fiarse del formato. */
export function readRoutineExercises(raw: unknown): RoutineExercise[] {
  if (!Array.isArray(raw)) return [];
  const out: RoutineExercise[] = [];
  for (const e of raw.slice(0, MAX_ROUTINE_EXERCISES)) {
    if (!e || typeof e !== "object") continue;
    const { name, sets, reps } = e as Record<string, unknown>;
    if (typeof name !== "string" || !name.trim()) continue;
    const n = typeof sets === "number" && Number.isInteger(sets) ? Math.max(1, Math.min(30, sets)) : 3;
    out.push({ name: name.trim().slice(0, 60), sets: n, reps: typeof reps === "string" && reps ? reps.slice(0, 7) : "10" });
  }
  return out;
}
