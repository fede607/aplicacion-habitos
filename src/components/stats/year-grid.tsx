import { diffDays, eachDay, isoWeekday, type IsoDate } from "@/lib/dates";
import { dayPercent, type DayStat } from "@/lib/stats";

const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

function cellClass(pct: number | null, future: boolean): string {
  if (future) return "bg-surface-2/40";
  if (pct === null) return "bg-surface-2";
  if (pct >= 100) return "bg-primary";
  if (pct >= 75) return "bg-primary/75";
  if (pct >= 50) return "bg-primary/50";
  if (pct > 0) return "bg-primary/30";
  return "bg-surface-2";
}

/** Tu año en cuadrados: una celda por día, más naranja cuanto más cumples. */
export function YearGrid({ series, start, end, today }: { series: DayStat[]; start: IsoDate; end: IsoDate; today: IsoDate }) {
  const byDay = new Map(series.map((s) => [s.day, s]));
  const days = eachDay(start, end);
  const lead = isoWeekday(start) - 1; // huecos para alinear la 1ª semana (lunes arriba)
  const cols = Math.ceil((lead + days.length) / 7);
  const perfect = days.filter((d) => d <= today && (dayPercent(byDay.get(d) ?? { required: 0, completed: 0 }) ?? 0) >= 100).length;
  const elapsed = Math.max(0, Math.min(days.length, diffDays(today, start) + 1));
  const monthLabels = days
    .map((d, i) => ({ d, col: Math.floor((lead + i) / 7) }))
    .filter(({ d }) => d.endsWith("-01") || d === start)
    .filter((m, i, arr) => i === 0 || m.col - arr[i - 1].col >= 3);

  return (
    <div className="grid gap-2">
      <div className="overflow-x-auto pb-1">
        <div style={{ minWidth: `${cols * 11}px` }}>
          <div className="relative mb-1 h-3 text-[9px] text-muted" aria-hidden="true">
            {monthLabels.map(({ d, col }) => (
              <span key={d} className="absolute" style={{ left: `${(col / cols) * 100}%` }}>
                {MONTHS[Number(d.slice(5, 7)) - 1]}
              </span>
            ))}
          </div>
          <div
            className="grid gap-[3px]"
            style={{ gridTemplateRows: "repeat(7, 1fr)", gridAutoFlow: "column", gridTemplateColumns: `repeat(${cols}, 1fr)` }}
            role="img"
            aria-label={`Tu año en cuadrados: ${perfect} días perfectos de ${elapsed} transcurridos`}
          >
            {Array.from({ length: lead }, (_, i) => (
              <span key={`l${i}`} className="aspect-square" />
            ))}
            {days.map((d) => {
              const s = byDay.get(d);
              const pct = s ? dayPercent(s) : null;
              const future = d > today;
              return (
                <span
                  key={d}
                  title={future ? d : `${d} · ${pct === null ? "sin datos" : `${pct}%`}`}
                  className={`aspect-square rounded-[3px] ${cellClass(pct, future)} ${d === today ? "ring-1 ring-foreground" : ""}`}
                />
              );
            })}
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between text-[11px] text-muted">
        <span>
          <b className="text-foreground tabular-nums">{perfect}</b> días perfectos · día <b className="text-foreground tabular-nums">{elapsed}</b> de {days.length}
        </span>
        <span className="flex items-center gap-1" aria-hidden="true">
          menos
          {["bg-surface-2", "bg-primary/30", "bg-primary/50", "bg-primary/75", "bg-primary"].map((c) => (
            <i key={c} className={`size-2.5 rounded-[3px] ${c}`} />
          ))}
          más
        </span>
      </div>
    </div>
  );
}
