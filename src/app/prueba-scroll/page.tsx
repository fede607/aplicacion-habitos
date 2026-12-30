import type { Metadata } from "next";
import Link from "next/link";

// Página TEMPORAL de diagnóstico: aísla qué elemento provoca el artefacto gráfico al hacer scroll.
export const metadata: Metadata = { title: "Prueba de scroll", robots: { index: false, follow: false } };

const VARIANTS: Record<string, string> = {
  a: "A · cajas planas, sin redondeo ni sombra",
  b: "B · + bordes redondeados",
  c: "C · + sombra y fondo translúcido (como las tarjetas)",
  d: "D · + botones con animación al pulsar",
  e: "E · + cabecera fija y barra inferior fija",
  f: "F · como E pero cada tarjeta en su propia capa",
};

export default async function ScrollTest({ searchParams }: PageProps<"/prueba-scroll">) {
  const raw = (await searchParams).v;
  const v = typeof raw === "string" && raw in VARIANTS ? raw : "a";
  const level = "abcdef".indexOf(v);
  const cards = Array.from({ length: 30 }, (_, i) => i + 1);

  return (
    <div className="min-h-dvh bg-background text-foreground">
      {level >= 4 ? (
        <header className="sticky top-0 z-30 border-b border-border bg-background px-4 py-3 font-bold">Cabecera fija</header>
      ) : null}
      <main className={level >= 4 ? "px-4 pt-5 pb-28" : "px-4 py-5"}>
        <nav className="mb-4 flex flex-wrap gap-2 text-sm">
          {Object.keys(VARIANTS).map((k) => (
            <Link key={k} href={`/prueba-scroll?v=${k}`} className={`rounded-full border border-border px-3 py-2 ${k === v ? "bg-primary text-white" : "bg-surface"}`}>
              {k.toUpperCase()}
            </Link>
          ))}
        </nav>
        <p className="mb-4 text-sm text-muted">{VARIANTS[v]}. Haz scroll rápido arriba y abajo varias veces.</p>
        <ul className="grid gap-3">
          {cards.map((n) => (
            <li
              key={n}
              className={[
                "flex items-center justify-between gap-3 border border-border p-3.5",
                level >= 1 ? "rounded-2xl" : "",
                level >= 2 ? "bg-success-soft/40 shadow-card" : "bg-surface",
                level >= 3 ? "transition-colors" : "",
                level >= 5 ? "transform-gpu" : "",
              ].join(" ")}
            >
              <span className="font-semibold">Tarjeta {n} · Lectura 20 páginas</span>
              <button
                type="button"
                className={`grid size-12 place-items-center border-2 border-border bg-surface-2 ${level >= 1 ? "rounded-2xl" : ""} ${level >= 3 ? "transition-transform active:scale-90" : ""}`}
                aria-label={`Marcar ${n}`}
              >
                ✓
              </button>
            </li>
          ))}
        </ul>
      </main>
      {level >= 4 ? (
        <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface py-4 text-center text-sm">Barra inferior fija</nav>
      ) : null}
    </div>
  );
}
