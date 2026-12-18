"use server";

import { revalidatePath } from "next/cache";
import { fail, type ActionResult } from "@/lib/errors";
import { parseRoutineText } from "@/lib/routines";
import { routineSchema, uuidSchema } from "@/lib/validation";
import { authed, NOT_AUTHENTICATED } from "./_helpers";

/** Crea o edita una rutina propia. La base de datos sólo deja tocar las de la propia persona (RLS). */
export async function saveRoutine(input: unknown): Promise<ActionResult<{ id: string }>> {
  const parsed = routineSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Revisa la rutina." };
  const list = parseRoutineText(parsed.data.text);
  if (!list.ok) return { ok: false, error: list.error };
  const { supabase, userId } = await authed();
  if (!userId) return NOT_AUTHENTICATED;
  const { id, name, type } = parsed.data;
  if (id) {
    const { error } = await supabase.from("routines").update({ name, type, exercises: list.exercises, updated_at: new Date().toISOString() }).eq("id", id).eq("user_id", userId);
    if (error) return fail(error, "saveRoutine:update");
    revalidatePath("/workouts/rutinas");
    return { ok: true, data: { id } };
  }
  const { data, error } = await supabase.from("routines").insert({ user_id: userId, name, type, exercises: list.exercises }).select("id").single();
  if (error || !data) return fail(error, "saveRoutine:insert");
  revalidatePath("/workouts/rutinas");
  return { ok: true, data: { id: data.id } };
}

export async function deleteRoutine(id: unknown): Promise<ActionResult> {
  const parsed = uuidSchema.safeParse(id);
  if (!parsed.success) return { ok: false, error: "Rutina no válida." };
  const { supabase, userId } = await authed();
  if (!userId) return NOT_AUTHENTICATED;
  const { error } = await supabase.from("routines").delete().eq("id", parsed.data).eq("user_id", userId);
  if (error) return fail(error, "deleteRoutine");
  revalidatePath("/workouts/rutinas");
  return { ok: true, data: undefined };
}
