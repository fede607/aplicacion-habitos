import type { Metadata } from "next";
import { ProLocked } from "@/components/pro/pro-locked";
import { requireProPage } from "@/lib/data/session";
import { addDays, isIsoDate } from "@/lib/dates";
import { Card, CardContent } from "@/components/ui/card";
import type { WorkoutPrefill } from "@/components/workouts/workout-form";
import { NewWorkoutForm } from "@/components/workouts/new-workout-form";
import { loadSetsContext } from "@/lib/data/workout-sets";
import { planToDrafts, type ExerciseDraft } from "@/lib/workout-sets";
import { applyPhase, cyclePhase } from "@/lib/training/engine";
import { loadTrainingProfile, planFromRow, sessionPrefill, todaysSession } from "@/lib/training/user-plan";

export const metadata: Metadata = { title: "Nuevo entrenamiento" };

export default async function NewWorkoutPage({ searchParams }: PageProps<"/workouts/new">) {
  const gate = await requireProPage();
  if (!gate) return <ProLocked feature="workouts" />;
  const { supabase, userId, today } = gate;
  const params = await searchParams;
  const minDate = addDays(today, -60);
  const date = typeof params.date === "string" && isIsoDate(params.date) && params.date <= today && params.date >= minDate ? params.date : today;
  // Desde el plan: se rellena con la sesión de hoy (se puede editar antes de guardar).
  let prefill: WorkoutPrefill | undefined;
  // Desde el plan, las series también vienen preparadas: un ejercicio por fila con su objetivo en gris.
  let initialSets: ExerciseDraft[] = [];
  if (params.from === "plan") {
    const row = await loadTrainingProfile(supabase, userId);
    const day = row ? todaysSession(planFromRow(row, today), today) : null;
    if (row && day) {
      const phased = applyPhase(day, cyclePhase(row.updated_at, today));
      prefill = sessionPrefill(phased, row);
      initialSets = planToDrafts(phased.exercises.map((e) => ({ name: e.name, sets: e.sets, reps: e.reps })));
    }
  }
  const { lastTime, suggestions } = await loadSetsContext(supabase, userId, null, date);
  return (
    <div className="mx-auto grid max-w-2xl gap-6">
      <h1 className="text-2xl font-bold tracking-tight">{prefill ? "Sesión de hoy (de tu plan)" : "Nuevo entrenamiento"}</h1>
      {prefill ? <p className="-mt-4 text-sm text-muted">Ya está rellena con tu plan. Ajusta pesos o repeticiones reales y guarda.</p> : null}
      <Card>
        <CardContent className="p-4 sm:p-6">
          <NewWorkoutForm
            defaultDate={date}
            minDate={minDate}
            maxDate={today}
            prefill={prefill}
            initialSets={initialSets}
            lastTime={lastTime}
            suggestions={suggestions}
          />
        </CardContent>
      </Card>
    </div>
  );
}
