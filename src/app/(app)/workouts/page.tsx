import type { Metadata } from "next";
import { ProLocked } from "@/components/pro/pro-locked";
import Link from "next/link";
import { BedDouble, BookOpen, ChevronRight, ClipboardList, Clock, Dumbbell, ListChecks, Plus, TrendingUp } from "lucide-react";
import { requireProPage } from "@/lib/data/session";
import { getWorkoutsPage, getWorkoutTotals } from "@/lib/data/queries";
import { formatLongDate, formatMinutes, startOfMonth } from "@/lib/dates";
import { WORKOUT_EMOJI, WORKOUT_LABELS } from "@/lib/labels";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Stat } from "@/components/ui/stat";
import { summarizeRows } from "@/lib/workout-sets";
import { addDays } from "@/lib/dates";
import { weeklyBalance } from "@/lib/training-balance";

export const metadata: Metadata = { title: "Entrenamientos" };

export default async function WorkoutsPage({ searchParams }: PageProps<"/workouts">) {
  const gate = await requireProPage();
  if (!gate) return <ProLocked feature="workouts" />;
  const { supabase, userId, today } = gate;
  const params = await searchParams;
  const page = Math.max(0, Math.min(1000, Number.parseInt(typeof params.page === "string" ? params.page : "0", 10) || 0));

  const [{ items, hasMore }, month, total] = await Promise.all([
    getWorkoutsPage(supabase, userId, page),
    getWorkoutTotals(supabase, userId, startOfMonth(today), today),
    getWorkoutTotals(supabase, userId),
  ]);

  // Equilibrio de la semana (sólo describe; sin presión): fechas reales de los últimos 28 días.
  const { data: recentDates } = await supabase.from("workouts").select("workout_date").eq("user_id", userId).gte("workout_date", addDays(today, -28)).lte("workout_date", today);
  const balance = weeklyBalance((recentDates ?? []).map((w) => w.workout_date), today);

  // Resumen de series de los entrenos que se ven en esta página (sólo los que tienen series anotadas).
  const { data: setRows } = items.length
    ? await supabase.from("workout_sets").select("workout_id, exercise, reps, weight_kg").in("workout_id", items.map((w) => w.id)).eq("user_id", userId)
    : { data: [] };
  const setsByWorkout = new Map<string, { exercise: string; reps: number; weight_kg: number | null }[]>();
  for (const r of setRows ?? []) setsByWorkout.set(r.workout_id, [...(setsByWorkout.get(r.workout_id) ?? []), r]);
  const fmt = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 1 });

  return (
    <div className="grid gap-6">
      <header className="flex items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-widest text-ember uppercase">Entrenamiento</p>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Tus sesiones</h1>
        </div>
        <Button asChild>
          <Link href="/workouts/new">
            <Plus aria-hidden="true" />
            Nuevo
          </Link>
        </Button>
      </header>

      <Link href="/plan" className="pro-gradient flex items-center gap-3 rounded-2xl p-4">
        <ClipboardList className="size-6 shrink-0" aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="block font-bold">Mi plan personalizado</span>
          <span className="block text-sm opacity-90">Rutina, series y calorías según tu físico y objetivo</span>
        </span>
        <ChevronRight className="size-5 shrink-0" aria-hidden="true" />
      </Link>

      <Link href="/workouts/ejercicios" className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-4 shadow-card transition-colors hover:bg-surface-2">
        <BookOpen className="size-6 shrink-0 text-ember" aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="block font-bold">Biblioteca de ejercicios</span>
          <span className="block text-sm text-muted">Los 3 mejores de cada músculo y cómo hacerlos bien</span>
        </span>
        <ChevronRight className="size-5 shrink-0 text-muted" aria-hidden="true" />
      </Link>

      <section aria-label="Descanso y equilibrio" className="flex items-start gap-3 rounded-2xl border border-border bg-surface p-4 shadow-card">
        <BedDouble className="mt-0.5 size-6 shrink-0 text-ember" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="font-bold">Descanso y equilibrio</p>
          <p className="text-sm text-muted">{balance.message}</p>
          <p className="mt-1 text-xs text-muted">Últimas 4 semanas: {balance.weeks.join(" · ")} sesiones</p>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3">
        <Link href="/workouts/rutinas" className="flex items-center gap-2 rounded-2xl border border-border bg-surface p-4 font-semibold shadow-card transition-colors hover:bg-surface-2">
          <ListChecks className="size-5 shrink-0 text-ember" aria-hidden="true" />
          Mis rutinas
        </Link>
        <Link href="/workouts/progreso" className="flex items-center gap-2 rounded-2xl border border-border bg-surface p-4 font-semibold shadow-card transition-colors hover:bg-surface-2">
          <TrendingUp className="size-5 shrink-0 text-ember" aria-hidden="true" />
          Mi progreso
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Este mes" icon={<Dumbbell />} tone="ember" value={month.count} />
        <Stat label="Tiempo este mes" icon={<Clock />} tone="ember" value={formatMinutes(month.minutes)} />
        <Stat label="Total" icon={<Dumbbell />} value={total.count} />
        <Stat label="Tiempo total" icon={<Clock />} value={formatMinutes(total.minutes)} />
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<Dumbbell />}
          title={page === 0 ? "Aún no hay entrenamientos" : "No hay más entrenamientos"}
          description="Registra tipo, duración, sensación y qué quieres mejorar la próxima vez."
          action={
            <Button asChild>
              <Link href="/workouts/new">Registrar el primero</Link>
            </Button>
          }
        />
      ) : (
        <ul className="grid gap-3">
          {items.map((w) => (
            <li key={w.id}>
              <Link href={`/workouts/${w.id}`} className="block rounded-2xl border border-border bg-surface p-4 shadow-card transition-colors hover:bg-surface-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold">
                      <span aria-hidden="true">{WORKOUT_EMOJI[w.type]}</span> {WORKOUT_LABELS[w.type]}
                    </p>
                    <p className="text-sm text-muted first-letter:uppercase">{formatLongDate(w.workout_date)}</p>
                  </div>
                  <div className="tabular shrink-0 text-right text-sm">
                    <p className="font-semibold">{w.duration_min} min</p>
                    {w.feeling ? <p className="text-muted">Sensación {w.feeling}/10</p> : null}
                  </div>
                </div>
                {setsByWorkout.has(w.id)
                  ? (() => {
                      const t = summarizeRows(setsByWorkout.get(w.id) ?? []);
                      return (
                        <p className="tabular mt-2 text-sm font-medium">
                          <span aria-hidden="true">🏋️</span> {t.exercises} {t.exercises === 1 ? "ejercicio" : "ejercicios"} · {t.sets} {t.sets === 1 ? "serie" : "series"} · {t.reps} reps
                          {t.volumeKg ? ` · ${fmt.format(t.volumeKg)} kg` : ""}
                        </p>
                      );
                    })()
                  : null}
                {w.notes ? <p className="mt-2 line-clamp-2 text-sm break-words text-muted">{w.notes}</p> : null}
                {w.next_goal ? <p className="mt-1 text-sm break-words"><span className="font-medium text-primary">Próximo:</span> {w.next_goal}</p> : null}
              </Link>
            </li>
          ))}
        </ul>
      )}

      <nav aria-label="Paginación" className="flex justify-between">
        {page > 0 ? (
          <Button asChild variant="outline">
            <Link href={`/workouts?page=${page - 1}`}>Más recientes</Link>
          </Button>
        ) : <span />}
        {hasMore ? (
          <Button asChild variant="outline">
            <Link href={`/workouts?page=${page + 1}`}>Anteriores</Link>
          </Button>
        ) : null}
      </nav>
    </div>
  );
}
