"use client";

import { TodayTracker, type TrackerHabit } from "@/components/habits/today-tracker";
import type { SyncApi } from "@/components/habits/use-habit-sync";

const base = { description: "", weekdays: [] as number[], weekly_target: null as number | null, is_optional: false, is_active: true, starts_on: "2026-01-01", target_value: null as number | null, unit: "", tracking_type: "check" as const, weekDone: 0 };

// Datos de EJEMPLO sólo para esta prueba de diagnóstico (no son datos de nadie).
const HABITS: TrackerHabit[] = [
  { ...base, id: "h1", name: "Dormir 7-8 horas", icon: "bed", color: "#6366f1", frequency: "daily", goal: "7-8 h" },
  { ...base, id: "h2", name: "Lectura", icon: "book-open", color: "#a855f7", frequency: "daily", goal: "20 páginas", tracking_type: "count", target_value: 20, unit: "páginas" },
  { ...base, id: "h3", name: "Reflexión diaria", icon: "notebook-pen", color: "#ec4899", frequency: "daily", goal: "5 min", tracking_type: "duration", target_value: 5 },
  { ...base, id: "h4", name: "Foco digital", icon: "brain", color: "#14b8a6", frequency: "daily", goal: "Máx. 30 min de redes" },
  { ...base, id: "h5", name: "Aprendizaje / estudio", icon: "graduation-cap", color: "#eab308", frequency: "daily", goal: "1 h de foco" },
  { ...base, id: "h6", name: "Meditación", icon: "leaf", color: "#22c55e", frequency: "daily", goal: "5 min", tracking_type: "duration", target_value: 5 },
  { ...base, id: "h7", name: "Sin ultraprocesados", icon: "apple", color: "#f97316", frequency: "daily", goal: "" },
  { ...base, id: "h8", name: "Agua", icon: "droplet", color: "#0ea5e9", frequency: "daily", goal: "2 L", tracking_type: "count", target_value: 2, unit: "L" },
  { ...base, id: "h9", name: "Orden", icon: "sparkles", color: "#f43f5e", frequency: "daily", goal: "" },
  { ...base, id: "h10", name: "Caminar", icon: "footprints", color: "#84cc16", frequency: "daily", goal: "30 min", tracking_type: "duration", target_value: 30 },
  { ...base, id: "h11", name: "Entrenamiento", icon: "dumbbell", color: "#ef4444", frequency: "weekly_target", weekly_target: 5, goal: "45-60 min" },
  { ...base, id: "h12", name: "Claude", icon: "rocket", color: "#f87171", frequency: "weekly_target", weekly_target: 5, goal: "30" },
];

const STATUSES = { h1: "done", h4: "done", h7: "done", h9: "done", h2: "skipped", h3: "skipped", h5: "skipped", h6: "skipped" } as const;

// Guardado simulado: sin red ni base de datos.
const FAKE_API: SyncApi = {
  setHabitStatus: async ({ status }) => ({ ok: true, data: { status } }),
  setHabitProgress: async ({ value }) => ({ ok: true, data: { value, status: value === null ? null : "missed" } }),
};

export function TodayDemo() {
  return <TodayTracker date="2026-12-31" habits={HABITS} initialStatuses={{ ...STATUSES }} editable api={FAKE_API} />;
}
