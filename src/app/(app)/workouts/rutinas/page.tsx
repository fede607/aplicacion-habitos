import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { ProLocked } from "@/components/pro/pro-locked";
import { requireProPage } from "@/lib/data/session";
import { readRoutineExercises } from "@/lib/routines";
import { RoutinesManager } from "@/components/workouts/routines-manager";

export const metadata: Metadata = { title: "Mis rutinas" };

export default async function RoutinesPage() {
  const gate = await requireProPage();
  if (!gate) return <ProLocked feature="workouts" />;
  const { supabase, userId } = gate;
  const { data } = await supabase.from("routines").select("id, name, type, exercises").eq("user_id", userId).order("created_at", { ascending: true });
  const routines = (data ?? []).map((r) => ({ id: r.id, name: r.name, type: r.type, exercises: readRoutineExercises(r.exercises) }));
  return (
    <div className="mx-auto grid max-w-2xl gap-6">
      <header>
        <Link href="/workouts" className="mb-2 inline-flex items-center gap-1 text-sm text-muted hover:text-foreground">
          <ChevronLeft className="size-4" aria-hidden="true" />
          Entrenamientos
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">Mis rutinas</h1>
        <p className="text-sm text-muted">Guarda tus sesiones tipo y empieza una con las series ya preparadas. Máximo 20.</p>
      </header>
      <RoutinesManager routines={routines} />
    </div>
  );
}
