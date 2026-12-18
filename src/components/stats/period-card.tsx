import Link from "next/link";
import { CalendarRange } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PERIODS, PERIOD_LABELS, type NumericTotal, type PeriodKey, type PeriodSummary } from "@/lib/period-analytics";
import { cn } from "@/lib/utils";

function delta(cur: number, prev: number | null) {
  if (prev === null) return null;
  const d = Math.round((cur - prev) * 10) / 10;
  return d === 0 ? "igual que antes" : `${d > 0 ? "+" : ""}${d} vs. periodo anterior`;
}

export function PeriodCard({
  period,
  summary,
  previous,
  numeric,
}: {
  period: PeriodKey;
  summary: PeriodSummary;
  /** null si el periodo anterior es anterior al inicio del reto. */
  previous: PeriodSummary | null;
  numeric: NumericTotal[];
}) {
  const pct = summary.percent;
  const deltaPct = pct !== null && previous?.percent != null ? pct - previous.percent : null;
  return (
    <Card>
      <CardHeader>
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <CalendarRange className="size-4 text-primary" aria-hidden="true" /> Por periodo
          </CardTitle>
          <nav aria-label="Periodo" className="flex gap-1.5">
            {PERIODS.map((p) => (
              <Link
                key={p}
                href={`/progress?periodo=${p}`}
                aria-current={p === period ? "page" : undefined}
                className={cn("rounded-full border px-3 py-1 text-sm", p === period ? "border-primary bg-primary-soft font-semibold" : "border-border bg-surface text-muted")}
              >
                {PERIOD_LABELS[p]}
              </Link>
            ))}
          </nav>
        </div>
      </CardHeader>
      <CardContent className="grid gap-4">
        <div className="grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
          <div className="rounded-xl bg-surface-2 p-3">
            <p className="text-[11px] text-muted">Cumplimiento</p>
            <p className="tabular text-2xl font-bold">{pct === null ? "—" : `${pct}%`}</p>
            {deltaPct !== null ? <p className="text-[11px] text-muted">{deltaPct > 0 ? "+" : ""}{deltaPct} pts vs. anterior</p> : null}
          </div>
          <div className="rounded-xl bg-surface-2 p-3">
            <p className="text-[11px] text-muted">Días cumplidos</p>
            <p className="tabular text-2xl font-bold">{summary.goodDays}</p>
          </div>
          <div className="rounded-xl bg-surface-2 p-3">
            <p className="text-[11px] text-muted">Días a medias</p>
            <p className="tabular text-2xl font-bold">{summary.missedDays}</p>
          </div>
          <div className="rounded-xl bg-surface-2 p-3">
            <p className="text-[11px] text-muted">Sin datos</p>
            <p className="tabular text-2xl font-bold">{summary.noDataDays}</p>
          </div>
        </div>
        <p className="text-xs text-muted">
          El porcentaje cuenta sólo los {summary.trackedDays} días en que anotaste algo. Los {summary.noDataDays} días sin registros no se tratan como fallados, y los {summary.restDays} de descanso no cuentan.
        </p>

        {numeric.length ? (
          <div>
            <p className="mb-2 text-sm font-medium">Tiempo y cantidades</p>
            <ul className="grid gap-1.5">
              {numeric.map((n) => (
                <li key={n.habitId} className="rounded-xl bg-surface-2 px-3 py-2 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <span className="min-w-0 truncate">{n.name}</span>
                    <b className="tabular shrink-0">
                      {n.total} {n.unit}
                    </b>
                  </div>
                  <p className="text-xs text-muted">
                    {n.daysLogged === 0
                      ? "Aún sin valores anotados"
                      : `${n.daysLogged} días anotados · media ${n.average} ${n.unit}/día${n.daysOnTarget ? ` · objetivo en ${n.daysOnTarget}` : ""}${previous ? ` · ${delta(n.total, n.previousTotal) ?? ""}` : ""}`}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
