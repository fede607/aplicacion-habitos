import type { Metadata } from "next";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { BottomNav } from "@/components/layout/app-nav";
import { OfflineBanner } from "@/components/layout/offline-banner";
import { TodayDemo } from "./demo";

// Página TEMPORAL de diagnóstico: el componente REAL de Hoy con datos de ejemplo y guardado simulado.
export const metadata: Metadata = { title: "Prueba de Hoy", robots: { index: false, follow: false } };

export default async function TodayTest({ searchParams }: PageProps<"/prueba-hoy">) {
  const raw = (await searchParams).v;
  const v = raw === "b" || raw === "c" ? raw : "a";
  return (
    <div className="min-h-svh bg-background text-foreground">
      {v === "b" ? <header className="sticky top-0 z-30 border-b border-border bg-background px-4 py-3 font-bold">Year Arc</header> : null}
      {v === "c" ? (
        <header className="pt-safe sticky top-0 z-30 border-b border-border bg-background">
          <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
            <Link href="/prueba-hoy?v=c" aria-label="Year Arc, inicio">
              <Logo className="[&_span]:text-base" />
            </Link>
            <Link href="/pro" className="pro-gradient inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-bold">
              <Sparkles className="size-4" aria-hidden="true" />
              Pro
            </Link>
          </div>
          <OfflineBanner />
        </header>
      ) : null}
      <main className={v === "a" ? "mx-auto max-w-5xl px-4 py-5" : "mx-auto max-w-5xl px-4 pt-5 pb-28"}>
        <nav className="mb-4 flex flex-wrap gap-2 text-sm">
          <Link href="/prueba-hoy?v=a" className="rounded-full border border-border bg-surface px-3 py-2">A · solo el componente</Link>
          <Link href="/prueba-hoy?v=b" className="rounded-full border border-border bg-surface px-3 py-2">B · cabecera y barra simples</Link>
          <Link href="/prueba-hoy?v=c" className="rounded-full border border-border bg-surface px-3 py-2">C · cabecera y barra reales</Link>
        </nav>
        <TodayDemo />
      </main>
      {v === "b" ? <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface py-4 text-center text-sm">Barra inferior fija</nav> : null}
      {v === "c" ? <BottomNav /> : null}
    </div>
  );
}
