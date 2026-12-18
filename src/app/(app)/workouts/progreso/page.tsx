import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, Trophy } from "lucide-react";
import { ProLocked } from "@/components/pro/pro-locked";
import { requireProPage } from "@/lib/data/session";
import { buildProgress, personalBest } from "@/lib/exercise-progress";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ProgressChart } from "@/components/workouts/progress-chart";

export const metadata: Metadata = { title: "Progreso por ejercicio" };

const fmtDate = (iso: string) => new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));

export default async function ProgressPage({ searchParams }: PageProps<"/workouts/progreso">) {
  const gate = await requireProPage();
  if (!gate) return <ProLocked feature="workouts" />;
  const { supabase, userId } = gate;
  const params = await searchParams;

  const { data: sets } = await supabase
    .from("workout_sets")
    .select("workout_id, exercise, reps, weight_kg")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(2000);
  const ids = [...new Set((sets ?? []).map((s) => s.workout_id))];
  const { data: workouts } = ids.length ? await supabase.from("workouts").select("id, workout_date").in("id", ids.slice(0, 500)).eq("user_id", userId) : { data: [] };
  const dates = new Map((workouts ?? []).map((w) => [w.id, w.workout_date]));
  const all = buildProgress((sets ?? []).flatMap((s) => (dates.has(s.workout_id) ? [{ exercise: s.exercise, reps: s.reps, weight_kg: s.weight_kg, workout_date: dates.get(s.workout_id)! }] : [])));

  const wanted = typeof params.ejercicio === "string" ? params.ejercicio : "";
  const current = all.find((e) => e.key === wanted) ?? all[0];
  const metric = current?.hasWeight ? "e1rm" : "topReps";
  const unit = metric === "e1rm" ? "kg (1RM est.)" : "reps";
  const bestDate = current ? personalBest(current.sessions, metric) : null;
  const recent = current ? [...current.sessions].reverse().slice(0, 6) : [];

  return (
    <div className="mx-auto grid max-w-2xl gap-6">
      <header>
        <Link href="/workouts" className="mb-2 inline-flex items-center gap-1 text-sm text-muted hover:text-foreground">
          <ChevronLeft className="size-4" aria-hidden="true" />
          Entrenamientos
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">Progreso por ejercicio</h1>
        <p className="text-sm text-muted">Sólo con series que has anotado tú. Sin datos inventados.</p>
      </header>

      {!current ? (
        <EmptyState title="Aún no hay series" description="Anota series y kilos al guardar un entreno y aquí verás cómo evolucionas." />
      ) : (
        <>
          <nav aria-label="Ejercicios" className="flex flex-wrap gap-2">
            {all.slice(0, 30).map((e) => (
              <Link
                key={e.key}
                href={`/workouts/progreso?ejercicio=${encodeURIComponent(e.key)}`}
                aria-current={e.key === current.key ? "page" : undefined}
                className={`rounded-full border px-3 py-1.5 text-sm ${e.key === current.key ? "border-ember bg-ember/10 font-semibold" : "border-border bg-surface text-muted"}`}
              >
                {e.name}
              </Link>
            ))}
          </nav>
          <Card>
            <CardContent className="grid gap-4 p-4">
              <h2 className="font-bold">{current.name}</h2>
              <ProgressChart sessions={current.sessions} metric={metric} unit={unit} />
              {bestDate ? (
                <p className="flex items-center gap-2 text-sm">
                  <Trophy className="size-4 text-ember" aria-hidden="true" />
                  Mejor marca: {fmtDate(bestDate)}
                </p>
              ) : null}
              <ul className="grid gap-1 text-sm">
                {recent.map((s) => (
                  <li key={s.date} className="flex justify-between gap-3 border-t border-border pt-1.5 text-muted">
                    <span>{fmtDate(s.date)}</span>
                    <span>
                      {s.sets} {s.sets === 1 ? "serie" : "series"}
                      {s.topWeight !== null ? ` · máx ${s.topWeight} kg` : ""} · {s.topReps} reps
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
