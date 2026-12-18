import type { SessionPoint } from "@/lib/exercise-progress";

/** Línea simple (SVG, sin librerías) con los valores reales de cada sesión. */
export function ProgressChart({ sessions, metric, unit }: { sessions: SessionPoint[]; metric: "e1rm" | "topReps"; unit: string }) {
  const pts = sessions.flatMap((s, i) => (s[metric] === null ? [] : [{ i, v: s[metric] as number, date: s.date }]));
  if (pts.length < 2) return <p className="text-sm text-muted">Con 2 sesiones o más verás aquí tu evolución.</p>;
  const W = 320;
  const H = 120;
  const pad = 8;
  const min = Math.min(...pts.map((p) => p.v));
  const max = Math.max(...pts.map((p) => p.v));
  const span = max - min || 1;
  const x = (i: number) => pad + (i / Math.max(1, sessions.length - 1)) * (W - pad * 2);
  const y = (v: number) => H - pad - ((v - min) / span) * (H - pad * 2);
  const d = pts.map((p, k) => `${k === 0 ? "M" : "L"}${x(p.i).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");
  const last = pts[pts.length - 1];
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Evolución: de ${pts[0].v} a ${last.v} ${unit}`} className="h-32 w-full">
        <path d={d} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-ember" />
        {pts.map((p) => (
          <circle key={p.date} cx={x(p.i)} cy={y(p.v)} r="3.5" className="fill-ember" />
        ))}
      </svg>
      <figcaption className="mt-1 flex justify-between text-xs text-muted">
        <span>{pts[0].v} {unit}</span>
        <span>{last.v} {unit}</span>
      </figcaption>
    </figure>
  );
}
