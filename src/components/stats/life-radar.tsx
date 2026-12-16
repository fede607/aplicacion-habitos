import type { AreaScore } from "@/lib/life-areas";

const SIZE = 260;
const C = SIZE / 2;
const R = 82;

/** Rueda de áreas de vida (cuerpo, mente, foco…): % cumplido en los últimos 30 días. */
export function LifeRadar({ areas }: { areas: AreaScore[] }) {
  const axes = areas.length >= 3 ? areas : [];
  if (axes.length === 0) {
    return (
      <p className="rounded-2xl bg-surface-2 p-4 text-sm text-muted">
        Crea hábitos de al menos 3 áreas (cuerpo, mente, foco, salud…) y aquí verás tu rueda.
      </p>
    );
  }
  const n = axes.length;
  const ang = (i: number) => -Math.PI / 2 + (i / n) * Math.PI * 2;
  const pt = (i: number, f: number) => [C + Math.cos(ang(i)) * R * f, C + Math.sin(ang(i)) * R * f] as const;
  const ring = (f: number) => axes.map((_, i) => pt(i, f).join(",")).join(" ");
  const poly = axes.map((a, i) => pt(i, Math.max(0.04, (a.percent ?? 0) / 100)).join(",")).join(" ");
  const scored = axes.filter((a) => a.percent !== null);
  const lowest = scored.length ? scored.reduce((a, b) => ((b.percent ?? 0) < (a.percent ?? 0) ? b : a)) : null;
  const summary = axes.map((a) => `${a.label} ${a.percent ?? 0}%`).join(", ");

  return (
    <figure className="grid justify-items-center gap-2">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="w-full max-w-72" role="img" aria-label={`Rueda de áreas, últimos 30 días: ${summary}`}>
        <defs>
          <radialGradient id="radar-fill" cx="50%" cy="50%" r="60%">
            <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.55" />
            <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.25" />
          </radialGradient>
        </defs>
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <polygon key={f} points={ring(f)} fill="none" stroke="var(--border)" strokeWidth={1} />
        ))}
        {axes.map((_, i) => (
          <line key={i} x1={C} y1={C} x2={pt(i, 1)[0]} y2={pt(i, 1)[1]} stroke="var(--border)" strokeWidth={1} />
        ))}
        <polygon points={poly} fill="url(#radar-fill)" stroke="var(--primary)" strokeWidth={2} strokeLinejoin="round" />
        {axes.map((a, i) => {
          const [x, y] = pt(i, Math.max(0.04, (a.percent ?? 0) / 100));
          const [lx, ly] = pt(i, 1.28);
          const anchor = Math.abs(lx - C) < 6 ? "middle" : lx > C ? "start" : "end";
          return (
            <g key={a.category}>
              <circle cx={x} cy={y} r={3.5} fill="var(--primary)" stroke="var(--surface)" strokeWidth={1.5} />
              <text x={lx} y={ly - 2} textAnchor={anchor} className="fill-muted text-[9px] font-semibold tracking-widest uppercase">
                {a.label}
              </text>
              <text x={lx} y={ly + 10} textAnchor={anchor} className="fill-foreground text-[11px] font-bold">
                {a.percent === null ? "—" : `${a.percent}%`}
              </text>
            </g>
          );
        })}
      </svg>
      {lowest ? (
        <figcaption className="text-xs text-muted">
          Lo más flojo ahora: <b className="text-foreground">{lowest.label}</b>. Empieza por ahí.
        </figcaption>
      ) : null}
    </figure>
  );
}
