import "server-only";
import type { ServerSupabase } from "@/lib/supabase/server";
import { catalogExerciseNames } from "@/lib/training/catalog";
import { exerciseLookupKey, exerciseNames, lastTimeByExercise, type HistoryRow } from "@/lib/workout-sets";

/**
 * Historial de series para el editor: lo que hiciste la última vez en cada ejercicio
 * («Última vez · 8 nov · 3×10 · 40 kg») y los nombres que ya usaste (autocompletar).
 * Sólo datos propios: la base de datos no devuelve series de otras personas.
 */
export async function loadSetsContext(
  supabase: ServerSupabase,
  userId: string,
  currentWorkoutId: string | null,
  currentDate: string,
): Promise<{ lastTime: Record<string, string>; suggestions: string[] }> {
  let query = supabase
    .from("workout_sets")
    .select("workout_id, exercise, exercise_pos, set_no, reps, weight_kg")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(400);
  if (currentWorkoutId) query = query.neq("workout_id", currentWorkoutId);
  const { data: historyRows } = await query;
  const history: HistoryRow[] = historyRows ?? [];
  const ids = [...new Set(history.map((h) => h.workout_id))];
  const { data: workouts } = ids.length ? await supabase.from("workouts").select("id, workout_date").in("id", ids).eq("user_id", userId) : { data: [] };
  const dates = Object.fromEntries((workouts ?? []).map((w) => [w.id, w.workout_date]));
  const shortDate = (iso: string) => new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));
  const lastTime = Object.fromEntries(
    Object.entries(lastTimeByExercise(history, dates, currentWorkoutId ?? "", currentDate)).map(([key, v]) => [key, `Última vez · ${shortDate(v.date)} · ${v.text}`]),
  );
  // Autocompletar: primero los ejercicios que ya has hecho; después, los de la biblioteca.
  const mine = exerciseNames(history);
  const known = new Set(mine.map(exerciseLookupKey));
  const suggestions = [...mine, ...catalogExerciseNames().filter((n) => !known.has(exerciseLookupKey(n)))];
  return { lastTime, suggestions };
}
