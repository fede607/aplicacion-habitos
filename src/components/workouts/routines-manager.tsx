"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Play, Trash2 } from "lucide-react";
import { deleteRoutine, saveRoutine } from "@/app/actions/routines";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { WORKOUT_EMOJI, WORKOUT_LABELS } from "@/lib/labels";
import { routineToText, type RoutineExercise } from "@/lib/routines";
import type { WorkoutType } from "@/lib/database.types";

export type RoutineItem = { id: string; name: string; type: WorkoutType; exercises: RoutineExercise[] };

const TYPES = Object.keys(WORKOUT_LABELS) as WorkoutType[];

export function RoutinesManager({ routines }: { routines: RoutineItem[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [editing, setEditing] = useState<string | "new" | null>(routines.length === 0 ? "new" : null);
  const [name, setName] = useState("");
  const [type, setType] = useState<WorkoutType>("gym");
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);

  function open(r?: RoutineItem) {
    setEditing(r ? r.id : "new");
    setName(r?.name ?? "");
    setType(r?.type ?? "gym");
    setText(r ? routineToText(r.exercises) : "");
    setError(null);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    start(async () => {
      const res = await saveRoutine({ id: editing && editing !== "new" ? editing : undefined, name, type, text });
      if (!res.ok) return setError(res.error);
      setEditing(null);
      router.refresh();
    });
  }

  function remove(r: RoutineItem) {
    if (!window.confirm(`¿Borrar la rutina «${r.name}»? Tus entrenos ya guardados no se tocan.`)) return;
    start(async () => {
      const res = await deleteRoutine(r.id);
      if (!res.ok) setError(res.error);
      else router.refresh();
    });
  }

  return (
    <div className="grid gap-4">
      {routines.map((r) => (
        <Card key={r.id}>
          <CardContent className="grid gap-3 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-bold">
                  {WORKOUT_EMOJI[r.type]} {r.name}
                </p>
                <p className="text-sm text-muted">
                  {WORKOUT_LABELS[r.type]} · {r.exercises.length} {r.exercises.length === 1 ? "ejercicio" : "ejercicios"}
                </p>
              </div>
              <div className="flex shrink-0 gap-1">
                <Button variant="ghost" size="icon" aria-label={`Editar ${r.name}`} onClick={() => open(r)} disabled={pending}>
                  <Pencil aria-hidden="true" />
                </Button>
                <Button variant="ghost" size="icon" aria-label={`Borrar ${r.name}`} onClick={() => remove(r)} disabled={pending}>
                  <Trash2 aria-hidden="true" />
                </Button>
              </div>
            </div>
            <ul className="grid gap-0.5 text-sm text-muted">
              {r.exercises.map((x, i) => (
                <li key={i}>
                  {x.name} · {x.sets}×{x.reps}
                </li>
              ))}
            </ul>
            <Button asChild>
              <Link href={`/workouts/new?routine=${r.id}`}>
                <Play aria-hidden="true" />
                Empezar
              </Link>
            </Button>
          </CardContent>
        </Card>
      ))}

      {editing ? (
        <Card>
          <CardContent className="p-4">
            <form onSubmit={submit} className="grid gap-4" noValidate>
              <Field label="Nombre" htmlFor="routine-name">
                <Input id="routine-name" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="Ej.: Empuje (pecho y hombro)" />
              </Field>
              <Field label="Tipo" htmlFor="routine-type">
                <Select id="routine-type" value={type} onChange={(e) => setType(e.target.value as WorkoutType)}>
                  {TYPES.map((t) => (
                    <option key={t} value={t}>
                      {WORKOUT_LABELS[t]}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Ejercicios" htmlFor="routine-text" hint="Uno por línea. «Press banca 4x8-10» = 4 series de 8 a 10. Sin números, 3×10.">
                <Textarea id="routine-text" value={text} onChange={(e) => setText(e.target.value)} rows={7} placeholder={"Press banca 4x8-10\nPress militar 3x10\nFondos 3x12"} />
              </Field>
              {error ? (
                <p role="alert" className="text-sm text-danger">
                  {error}
                </p>
              ) : null}
              <div className="flex gap-2">
                <Button type="submit" disabled={pending}>
                  {pending ? "Guardando…" : "Guardar rutina"}
                </Button>
                {routines.length > 0 ? (
                  <Button type="button" variant="ghost" onClick={() => setEditing(null)} disabled={pending}>
                    Cancelar
                  </Button>
                ) : null}
              </div>
            </form>
          </CardContent>
        </Card>
      ) : (
        <Button variant="outline" onClick={() => open()}>
          Nueva rutina
        </Button>
      )}
      {!editing && error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
