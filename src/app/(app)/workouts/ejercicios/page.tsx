import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ChevronDown, ExternalLink } from "lucide-react";
import { ProLocked } from "@/components/pro/pro-locked";
import { requireProPage } from "@/lib/data/session";
import { CATALOG_SOURCE, EXERCISE_CATALOG } from "@/lib/training/catalog";

export const metadata: Metadata = { title: "Biblioteca de ejercicios" };

/** Los mejores ejercicios de cada grupo muscular, con la técnica clave de cada uno. */
export default async function ExerciseLibraryPage() {
  const gate = await requireProPage();
  if (!gate) return <ProLocked feature="workouts" />;

  return (
    <div className="mx-auto grid max-w-2xl gap-6">
      <header className="grid gap-2">
        <Link href="/workouts" className="inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden="true" /> Entrenamientos
        </Link>
        <p className="text-xs font-semibold tracking-widest text-ember uppercase">Entrenamiento</p>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Los mejores ejercicios por músculo</h1>
        <p className="text-sm text-muted">Los 3 mejores de cada grupo muscular y cómo hacerlos bien. Al anotar tus series te aparecen para elegirlos.</p>
        <nav aria-label="Grupos musculares" className="mt-1 flex flex-wrap gap-2">
          {EXERCISE_CATALOG.map((g) => (
            <a key={g.id} href={`#${g.id}`} className="rounded-full border border-border bg-surface px-3 py-1.5 text-sm font-medium hover:bg-surface-2">
              <span aria-hidden="true">{g.emoji}</span> {g.name}
            </a>
          ))}
        </nav>
      </header>

      {EXERCISE_CATALOG.map((g, gi) => (
        <details key={g.id} id={g.id} open={gi === 0} className="group scroll-mt-20 rounded-2xl border border-border bg-surface shadow-card">
          <summary className="flex cursor-pointer list-none items-center gap-3 p-4 [&::-webkit-details-marker]:hidden">
            <span className="text-2xl" aria-hidden="true">
              {g.emoji}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-bold">{g.name}</span>
              <span className="block truncate text-sm text-muted">{g.exercises.map((e) => e.name).join(" · ")}</span>
            </span>
            <ChevronDown className="size-5 shrink-0 text-muted transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="grid gap-3 px-4 pb-4">
            {g.note ? <p className="rounded-xl bg-surface-2 px-3 py-2 text-xs text-muted">{g.note}</p> : null}
            <ol className="grid gap-3">
              {g.exercises.map((e, i) => (
                <li key={e.name} className="grid gap-2 rounded-xl border border-border p-3">
                  <div className="flex items-start gap-3">
                    <span className="tabular grid size-7 shrink-0 place-items-center rounded-full bg-primary-soft text-sm font-bold text-primary">{i + 1}</span>
                    <div className="min-w-0">
                      <p className="font-semibold">
                        {e.name}
                        {e.advanced ? <span className="ml-2 rounded-full bg-warning-soft px-2 py-0.5 text-[11px] font-semibold text-warning">Avanzado</span> : null}
                      </p>
                      <p className="text-xs text-muted">{e.equipment}</p>
                    </div>
                  </div>
                  <ul className="grid list-disc gap-1 pl-12 text-sm">
                    {e.tips.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          </div>
        </details>
      ))}

      <p className="flex flex-wrap items-center gap-1 px-1 text-xs text-muted">
        Selección basada en el vídeo «{CATALOG_SOURCE.title}» ({CATALOG_SOURCE.authors}).
        <a href={CATALOG_SOURCE.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
          Ver el vídeo <ExternalLink className="size-3" aria-hidden="true" />
        </a>
        Si tienes alguna lesión o molestia, consulta antes con un profesional.
      </p>
    </div>
  );
}
