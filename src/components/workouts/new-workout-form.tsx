"use client";

import { useCallback, useRef } from "react";
import { toast } from "sonner";
import { saveWorkoutSets } from "@/app/actions/workout-sets";
import { WorkoutForm, type WorkoutPrefill } from "@/components/workouts/workout-form";
import { WorkoutSetsEditor } from "@/components/workouts/workout-sets-editor";
import { buildPayload, type ExerciseDraft } from "@/lib/workout-sets";

/**
 * Entreno nuevo con sus series en la misma pantalla. Al pulsar Guardar se guarda el entreno
 * y, justo después, sus series. Si las series fallasen, el entreno no se pierde: te lleva a él
 * para volver a guardarlas.
 */
export function NewWorkoutForm({
  defaultDate,
  minDate,
  maxDate,
  prefill,
  initialSets,
  lastTime,
  suggestions,
}: {
  defaultDate: string;
  minDate: string;
  maxDate: string;
  prefill?: WorkoutPrefill;
  initialSets: ExerciseDraft[];
  lastTime: Record<string, string>;
  suggestions: string[];
}) {
  const sets = useRef<ExerciseDraft[]>(initialSets);
  const onDraftChange = useCallback((next: ExerciseDraft[]) => {
    sets.current = next;
  }, []);

  return (
    <WorkoutForm
      defaultDate={defaultDate}
      minDate={minDate}
      maxDate={maxDate}
      prefill={prefill}
      beforeSubmit={() => {
        const built = buildPayload(sets.current);
        return built.ok ? null : built.error;
      }}
      afterSave={async (workout) => {
        const built = buildPayload(sets.current);
        if (!built.ok || built.exercises.length === 0) return null;
        try {
          const res = await saveWorkoutSets({ workoutId: workout.id, exercises: built.exercises });
          if (res.ok) return null;
          toast.error(`El entreno se ha guardado, pero las series no: ${res.error} Vuelve a guardarlas aquí.`);
        } catch {
          toast.error("El entreno se ha guardado, pero las series no (sin conexión). Vuelve a guardarlas aquí.");
        }
        return `/workouts/${workout.id}#series`;
      }}
      extra={
        <section className="grid gap-3 border-t border-border pt-5" aria-labelledby="series-title">
          <div>
            <h2 id="series-title" className="text-base font-bold tracking-tight">
              Series y repeticiones <span className="text-sm font-normal text-muted">(opcional)</span>
            </h2>
            <p className="text-sm text-muted">Anota cada serie de cada ejercicio, con sus repeticiones y kilos.</p>
          </div>
          <WorkoutSetsEditor
            workoutId=""
            initial={initialSets}
            lastTime={lastTime}
            suggestions={suggestions}
            planExercises={null}
            draft
            onDraftChange={onDraftChange}
          />
        </section>
      }
    />
  );
}
