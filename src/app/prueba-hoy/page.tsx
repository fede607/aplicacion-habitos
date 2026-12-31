import type { Metadata } from "next";
import Link from "next/link";
import { TodayDemo } from "./demo";

// Página TEMPORAL de diagnóstico: el componente REAL de Hoy con datos de ejemplo y guardado simulado.
export const metadata: Metadata = { title: "Prueba de Hoy", robots: { index: false, follow: false } };

export default async function TodayTest({ searchParams }: PageProps<"/prueba-hoy">) {
  const raw = (await searchParams).v;
  const shell = raw === "b";
  return (
    <div className="min-h-svh bg-background text-foreground">
      {shell ? <header className="sticky top-0 z-30 border-b border-border bg-background px-4 py-3 font-bold">Year Arc</header> : null}
      <main className={shell ? "mx-auto max-w-5xl px-4 pt-5 pb-28" : "mx-auto max-w-5xl px-4 py-5"}>
        <nav className="mb-4 flex gap-2 text-sm">
          <Link href="/prueba-hoy?v=a" className="rounded-full border border-border bg-surface px-3 py-2">A · solo el componente</Link>
          <Link href="/prueba-hoy?v=b" className="rounded-full border border-border bg-surface px-3 py-2">B · con cabecera y barra fijas</Link>
        </nav>
        <TodayDemo />
      </main>
      {shell ? <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface py-4 text-center text-sm">Barra inferior fija</nav> : null}
    </div>
  );
}
