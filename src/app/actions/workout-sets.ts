"use server";

import { revalidatePath } from "next/cache";
import { fail, type ActionResult } from "@/lib/errors";
import { workoutSetsSchema } from "@/lib/validation";
import { flattenPayload } from "@/lib/workout-sets";
import { authed, NOT_AUTHENTICATED } from "./_helpers";

/**
 * Guarda las series de un entreno (reemplaza las que había). Orden pensado para no perder datos:
 * 1) se guardan las series nuevas, 2) sólo entonces se borran las antiguas. Si algo se corta entre
 * medias quedan series repetidas (se arregla al guardar otra vez), nunca series perdidas.
 * Todo va con los permisos de la persona: la base de datos sólo deja tocar sus propios entrenos.
 */
export async function saveWorkoutSets(input: unknown): Promise<ActionResult<{ saved: number }>> {
  const parsed = workoutSetsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Revisa las series." };
  const { supabase, userId } = await authed();
  if (!userId) return NOT_AUTHENTICATED;
  const { workoutId, exercises } = parsed.data;

  const { data: workout, error: workoutError } = await supabase.from("workouts").select("id").eq("id", workoutId).eq("user_id", userId).maybeSingle();
  if (workoutError) return fail(workoutError, "saveWorkoutSets:workout");
  if (!workout) return { ok: false, error: "No se ha encontrado ese entrenamiento." };

  const { data: old, error: oldError } = await supabase.from("workout_sets").select("id").eq("workout_id", workoutId).eq("user_id", userId);
  if (oldError) return fail(oldError, "saveWorkoutSets:old");

  const rows = flattenPayload(exercises).map((r) => ({ ...r, workout_id: workoutId, user_id: userId }));
  if (rows.length) {
    const { error } = await supabase.from("workout_sets").insert(rows);
    if (error) return fail(error, "saveWorkoutSets:insert");
  }

  const oldIds = (old ?? []).map((r) => r.id);
  if (oldIds.length) {
    const { error } = await supabase.from("workout_sets").delete().in("id", oldIds).eq("user_id", userId);
    if (error) return fail(error, "saveWorkoutSets:cleanup", "Se han guardado, pero puede que algunas series salgan repetidas. Pulsa Guardar otra vez para limpiarlas.");
  }

  revalidatePath(`/workouts/${workoutId}`);
  revalidatePath("/workouts");
  return { ok: true, data: { saved: rows.length } };
}
