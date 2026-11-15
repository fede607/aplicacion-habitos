import type { Metadata } from "next";
import { ProLocked } from "@/components/pro/pro-locked";
import { notFound } from "next/navigation";
import { requireProPage } from "@/lib/data/session";
import { addDays } from "@/lib/dates";
import { uuidSchema } from "@/lib/validation";
import { Card, CardContent } from "@/components/ui/card";
import { WorkoutForm } from "@/components/workouts/workout-form";
import { WorkoutSetsEditor } from "@/components/workouts/workout-sets-editor";
import { applyPhase, cyclePhase } from "@/lib/training/engine";
import { loadTrainingProfile, planFromRow, todaysSession } from "@/lib/training/user-plan";
import { exerciseNames, groupRows, lastTimeByExercise, type HistoryRow, type SetRow } from "@/lib/workout-sets";

export const metadata: Metadata = { title: "Editar entrenamiento" };

export default async function EditWorkoutPage({ params }: PageProps<"/workouts/[id]">) {
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) notFound();
  const gate = await requireProPage();
  if (!gate) return <ProLocked feature="workouts" />;
  const { supabase, userId, today } = gate;
  // RLS garantiza que sólo se devuelven entrenamientos propios.
  const { data: workout } = await supabase.from("workouts").select("*").eq("id", id).eq("user_id", userId).maybeSingle();
  if (!workout) notFound();
  const minDate = addDays(today, -60);
  const editable = workout.workout_date >= minDate;

  // Series y repeticiones (tabla aparte): las de este entreno y el historial para mostrar «la última vez».
  const [{ data: setRows }, { data: historyRows }] = await Promise.all([
    supabase.from("workout_sets").select("exercise, exercise_pos, set_no, reps, weight_kg").eq("workout_id", id).eq("user_id", userId),
    supabase
      .from("workout_sets")
      .select("workout_id, exercise, exercise_pos, set_no, reps, weight_kg")
      .eq("user_id", userId)
      .neq("workout_id", id)
      .order("created_at", { ascending: false })
      .limit(400),
  ]);
  const history: HistoryRow[] = historyRows ?? [];
  const historyIds = [...new Set(history.map((h) => h.workout_id))];
  const { data: historyWorkouts } = historyIds.length ? await supabase.from("workouts").select("id, workout_date").in("id", historyIds).eq("user_id", userId) : { data: [] };
  const dates = Object.fromEntries((historyWorkouts ?? []).map((w) => [w.id, w.workout_date]));
  const shortDate = (iso: string) => new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));
  const lastTime = Object.fromEntries(
    Object.entries(lastTimeByExercise(history, dates, id, workout.workout_date)).map(([key, v]) => [key, `Última vez · ${shortDate(v.date)} · ${v.text}`]),
  );

  // Si este entreno es de hoy y tienes plan, se puede cargar la sesión de hoy como punto de partida.
  let planExercises: { name: string; sets: number; reps: string }[] | null = null;
  if (workout.workout_date === today) {
    const row = await loadTrainingProfile(supabase, userId);
    const day = row ? todaysSession(planFromRow(row, today), today) : null;
    if (row && day) {
      const phased = applyPhase(day, cyclePhase(row.updated_at, today));
      if (phased.exercises.length) planExercises = phased.exercises.map((e) => ({ name: e.name, sets: e.sets, reps: e.reps }));
    }
  }
  const saved: SetRow[] = setRows ?? [];

  return (
    <div className="mx-auto grid max-w-2xl gap-6">
      <h1 className="text-2xl font-bold tracking-tight">Editar entrenamiento</h1>
      {!editable ? <p className="rounded-xl bg-surface-2 px-4 py-3 text-sm text-muted">Los entrenamientos de hace más de 60 días ya no se pueden editar.</p> : null}
      <Card>
        <CardContent className="p-4 sm:p-6">
          <WorkoutForm workout={workout} defaultDate={workout.workout_date} minDate={minDate} maxDate={today} />
        </CardContent>
      </Card>

      <section id="series" className="scroll-mt-20" aria-labelledby="series-title">
        <Card>
          <CardContent className="grid gap-4 p-4 sm:p-6">
            <div>
              <h2 id="series-title" className="text-lg font-bold tracking-tight">
                Series y repeticiones
              </h2>
              <p className="text-sm text-muted">Anota cada serie de cada ejercicio, con sus repeticiones y kilos.</p>
            </div>
            <WorkoutSetsEditor
              workoutId={workout.id}
              initial={groupRows(saved)}
              lastTime={lastTime}
              suggestions={exerciseNames(history)}
              planExercises={planExercises}
              readOnly={!editable}
            />
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
