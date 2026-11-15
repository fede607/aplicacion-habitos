"use client";

import { useEffect, useId, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ClipboardList, Copy, LoaderCircle, Plus, Trash2, X } from "lucide-react";
import { saveWorkoutSets } from "@/app/actions/workout-sets";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  MAX_EXERCISES,
  MAX_SETS_PER_EXERCISE,
  buildPayload,
  describeSets,
  exerciseLookupKey,
  parseReps,
  parseWeight,
  planToDrafts,
  summarizeDrafts,
  type ExerciseDraft,
} from "@/lib/workout-sets";

type LastTime = Record<string, string>;

/** Lo que cuenta para saber si hay cambios sin guardar (sin los identificadores de pantalla). */
const snapshot = (exercises: ExerciseDraft[]) => JSON.stringify(exercises.map((e) => [e.name, e.sets.map((s) => [s.reps, s.weight])]));

const fmtNumber = (n: number) => new Intl.NumberFormat("es-ES", { maximumFractionDigits: 1 }).format(n);

/**
 * Series y repeticiones de un entreno, serie a serie. Se guarda aparte del formulario del entreno:
 * no cambia nada de lo que ya se anotaba (ejercicios en texto, notas, sensaciones…).
 */
export function WorkoutSetsEditor({
  workoutId,
  initial,
  lastTime,
  suggestions,
  planExercises,
  readOnly = false,
  draft = false,
  onDraftChange,
}: {
  workoutId: string;
  initial: ExerciseDraft[];
  /** Por nombre de ejercicio (en minúsculas): «Última vez · 8 nov · 3×10 · 40 kg». */
  lastTime: LastTime;
  suggestions: string[];
  /** Ejercicios del plan de hoy (sólo si este entreno es de hoy y hay plan). */
  planExercises: { name: string; sets: number; reps: string }[] | null;
  readOnly?: boolean;
  /** Modo «entreno nuevo»: sin botón propio; las series se guardan con el botón Guardar del entreno. */
  draft?: boolean;
  onDraftChange?: (exercises: ExerciseDraft[]) => void;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [exercises, setExercises] = useState<ExerciseDraft[]>(initial);
  const [saved, setSaved] = useState(() => snapshot(initial));
  const counter = useRef(1000);
  const listId = useId();
  const nextId = (prefix: string) => `${prefix}${counter.current++}`;

  const dirty = snapshot(exercises) !== saved;
  const totals = useMemo(() => summarizeDrafts(exercises), [exercises]);

  // En modo «entreno nuevo», quien guarda es el formulario del entreno: le pasamos siempre lo último escrito.
  useEffect(() => {
    onDraftChange?.(exercises);
  }, [exercises, onDraftChange]);

  // Aviso del navegador si intentas salir con series sin guardar.
  useEffect(() => {
    if (!dirty || draft) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, draft]);

  if (readOnly) {
    return (
      <div className="grid gap-3">
        {initial.length === 0 ? <p className="text-sm text-muted">No hay series registradas en este entreno.</p> : null}
        {initial.map((ex) => (
          <div key={ex.id} className="rounded-xl bg-surface-2 p-3 text-sm">
            <p className="font-semibold">{ex.name}</p>
            <p className="tabular text-muted">
              {describeSets(ex.sets.map((s) => ({ reps: Number(s.reps), weight_kg: s.weight ? Number(s.weight.replace(",", ".")) : null })))}
            </p>
          </div>
        ))}
      </div>
    );
  }

  const update = (id: string, fn: (e: ExerciseDraft) => ExerciseDraft) => setExercises((list) => list.map((e) => (e.id === id ? fn(e) : e)));

  const addExercise = () => {
    if (exercises.length >= MAX_EXERCISES) return toast.error(`Máximo ${MAX_EXERCISES} ejercicios.`);
    setExercises((list) => [...list, { id: nextId("e"), name: "", sets: [{ id: nextId("s"), reps: "", weight: "" }] }]);
  };

  const addSet = (exId: string) =>
    update(exId, (e) => {
      if (e.sets.length >= MAX_SETS_PER_EXERCISE) {
        toast.error(`Máximo ${MAX_SETS_PER_EXERCISE} series por ejercicio.`);
        return e;
      }
      // Como en las apps de gimnasio: la serie nueva copia la anterior para teclear menos.
      const last = e.sets.at(-1);
      return { ...e, sets: [...e.sets, { id: nextId("s"), reps: last?.reps ?? "", weight: last?.weight ?? "" }] };
    });

  const loadPlan = () => {
    if (!planExercises?.length) return;
    const drafts = planToDrafts(planExercises, counter.current);
    counter.current += drafts.length * 40;
    setExercises((list) => [...list.filter((e) => e.name.trim() || e.sets.some((s) => s.reps || s.weight)), ...drafts].slice(0, MAX_EXERCISES));
  };

  const save = () => {
    const built = buildPayload(exercises);
    if (!built.ok) return void toast.error(built.error);
    startTransition(async () => {
      try {
        const res = await saveWorkoutSets({ workoutId, exercises: built.exercises });
        if (res.ok) {
          toast.success(res.data.saved ? `Series guardadas ✓ (${res.data.saved})` : "Series borradas");
          setSaved(snapshot(exercises));
          router.refresh();
        } else {
          toast.error(res.error);
        }
      } catch {
        toast.error("Sin conexión. No se han guardado las series: inténtalo de nuevo.");
      }
    });
  };

  return (
    <div className="grid gap-4">
      <datalist id={listId}>
        {suggestions.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>

      {totals.sets > 0 ? (
        <dl className="grid grid-cols-4 gap-2 text-center" aria-label="Resumen de las series">
          {[
            ["Ejercicios", String(totals.exercises)],
            ["Series", String(totals.sets)],
            ["Reps", String(totals.reps)],
            ["Volumen", totals.volumeKg ? `${fmtNumber(totals.volumeKg)} kg` : "—"],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl bg-surface-2 px-1 py-2">
              <dd className="tabular text-base font-bold">{value}</dd>
              <dt className="text-[11px] text-muted">{label}</dt>
            </div>
          ))}
        </dl>
      ) : null}

      {exercises.length === 0 ? (
        <div className="grid gap-3 rounded-2xl border border-dashed border-border p-5 text-center">
          <p className="text-sm text-muted">Anota cada ejercicio con sus series, repeticiones y kilos. La próxima vez verás lo que hiciste hoy.</p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button type="button" onClick={addExercise}>
              <Plus aria-hidden="true" /> Añadir ejercicio
            </Button>
            {planExercises?.length ? (
              <Button type="button" variant="outline" onClick={loadPlan}>
                <ClipboardList aria-hidden="true" /> Cargar mi plan de hoy
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}

      {exercises.map((ex, exIndex) => {
        const hint = lastTime[exerciseLookupKey(ex.name)];
        const nameLabel = ex.name.trim() || `ejercicio ${exIndex + 1}`;
        return (
          <section key={ex.id} className="grid gap-2 rounded-2xl border border-border bg-surface p-3 shadow-card" aria-label={`Ejercicio ${exIndex + 1}`}>
            <div className="flex items-center gap-2">
              <Input
                value={ex.name}
                list={listId}
                maxLength={60}
                placeholder="Ejercicio (ej. Sentadilla)"
                aria-label={`Nombre del ejercicio ${exIndex + 1}`}
                className="font-semibold"
                onChange={(e) => update(ex.id, (x) => ({ ...x, name: e.target.value }))}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Quitar ${nameLabel}`}
                onClick={() => {
                  const filled = ex.sets.some((s) => s.reps || s.weight);
                  if (filled && !window.confirm(`¿Quitar «${nameLabel}» con sus series?`)) return;
                  setExercises((list) => list.filter((e) => e.id !== ex.id));
                }}
              >
                <Trash2 className="text-danger" aria-hidden="true" />
              </Button>
            </div>

            {hint ? <p className="tabular text-xs text-muted">{hint}</p> : null}
            {ex.targetReps ? (
              <p className="text-xs text-muted">
                Objetivo del plan: {ex.sets.length} × {ex.targetReps}
              </p>
            ) : null}

            <div className="grid grid-cols-[2rem_1fr_1fr_2.25rem] items-center gap-2 text-[11px] font-semibold tracking-wide text-muted uppercase">
              <span className="text-center">Serie</span>
              <span className="text-center">Reps</span>
              <span className="text-center">Kg</span>
              <span />
            </div>
            {ex.sets.map((s, i) => {
              const repsBad = Number.isNaN(parseReps(s.reps));
              const weightBad = Number.isNaN(parseWeight(s.weight));
              return (
                <div key={s.id} className="grid grid-cols-[2rem_1fr_1fr_2.25rem] items-center gap-2">
                  <span className="tabular text-center text-sm font-bold text-muted">{i + 1}</span>
                  <Input
                    value={s.reps}
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder={ex.targetReps ?? "10"}
                    aria-label={`Repeticiones de la serie ${i + 1} de ${nameLabel}`}
                    aria-invalid={repsBad}
                    className="tabular text-center"
                    onChange={(e) => update(ex.id, (x) => ({ ...x, sets: x.sets.map((y) => (y.id === s.id ? { ...y, reps: e.target.value.replace(/\D/g, "").slice(0, 3) } : y)) }))}
                  />
                  <Input
                    value={s.weight}
                    inputMode="decimal"
                    autoComplete="off"
                    placeholder="kg"
                    aria-label={`Kilos de la serie ${i + 1} de ${nameLabel}`}
                    aria-invalid={weightBad}
                    className="tabular text-center"
                    onChange={(e) => update(ex.id, (x) => ({ ...x, sets: x.sets.map((y) => (y.id === s.id ? { ...y, weight: e.target.value.replace(/[^\d.,]/g, "").slice(0, 5) } : y)) }))}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Quitar la serie ${i + 1} de ${nameLabel}`}
                    disabled={ex.sets.length === 1 && !s.reps && !s.weight}
                    onClick={() => update(ex.id, (x) => ({ ...x, sets: x.sets.length > 1 ? x.sets.filter((y) => y.id !== s.id) : [{ ...s, reps: "", weight: "" }] }))}
                  >
                    <X aria-hidden="true" />
                  </Button>
                </div>
              );
            })}

            <Button type="button" variant="secondary" size="sm" className="justify-self-start" onClick={() => addSet(ex.id)}>
              <Copy aria-hidden="true" /> Añadir serie
            </Button>
          </section>
        );
      })}

      {exercises.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={addExercise}>
            <Plus aria-hidden="true" /> Añadir ejercicio
          </Button>
          {planExercises?.length ? (
            <Button type="button" variant="ghost" onClick={loadPlan}>
              <ClipboardList aria-hidden="true" /> Cargar mi plan de hoy
            </Button>
          ) : null}
        </div>
      ) : null}

      <p className="text-xs text-muted">
        Los kilos son opcionales. En ejercicios por tiempo (plancha), apunta los segundos en «Reps». Estos datos son sólo tuyos.
        {draft ? " Se guardan al pulsar Guardar." : ""}
      </p>

      {draft ? null : (
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" size="lg" disabled={pending || !dirty} onClick={save} className="flex-1 sm:flex-none">
          {pending ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
          Guardar series
        </Button>
        {dirty ? <span className="text-sm text-warning">Hay cambios sin guardar</span> : saved !== snapshot([]) ? <span className="text-sm text-muted">Guardado ✓</span> : null}
      </div>
      )}
    </div>
  );
}
