"use client";

import { Check, CircleCheck, CloudOff, LoaderCircle, Minus, Plus, X } from "lucide-react";
import type { HabitLogStatus, HabitRow } from "@/lib/database.types";
import { describeFrequency } from "@/lib/labels";
import { isRequiredOn } from "@/lib/stats";
import { cn } from "@/lib/utils";
import { ProgressRing } from "@/components/ui/progress";
import { HabitIcon } from "./habit-icon";
import { useHabitSync, type SaveState, type SyncApi } from "./use-habit-sync";

type Status = HabitLogStatus | null;

export type TrackerHabit = Pick<
  HabitRow,
  | "id"
  | "name"
  | "description"
  | "icon"
  | "color"
  | "frequency"
  | "weekdays"
  | "weekly_target"
  | "is_optional"
  | "is_active"
  | "starts_on"
  | "goal"
  | "tracking_type"
  | "target_value"
  | "unit"
> & { weekDone: number };

export function TodayTracker({
  date,
  habits,
  initialStatuses,
  initialValues = {},
  editable,
  api,
}: {
  date: string;
  habits: TrackerHabit[];
  initialStatuses: Record<string, Status>;
  initialValues?: Record<string, number | null>;
  editable: boolean;
  /** Sólo para la página de pruebas: guardado simulado. */
  api?: SyncApi;
}) {
  const { statuses, values, saveStates, update, updateValue, pendingCount } = useHabitSync(date, initialStatuses, initialValues, api);

  const required = habits.filter((h) => isRequiredOn(h, date));
  const weekly = habits.filter((h) => h.frequency === "weekly_target");
  const others = habits.filter((h) => !required.includes(h) && !weekly.includes(h));

  const counted = required.filter((h) => statuses[h.id] !== "skipped");
  const done = counted.filter((h) => statuses[h.id] === "done").length;
  const percent = counted.length ? Math.round((done / counted.length) * 100) : 0;
  const anySaving = Object.values(saveStates).some((s) => s === "saving" || s === "retrying");

  const cardProps = (h: TrackerHabit) => ({
    habit: h,
    date,
    status: statuses[h.id] ?? null,
    saveState: saveStates[h.id] ?? "idle",
    editable,
    onChange: (s: Status) => update(h.id, s),
    value: values[h.id] ?? null,
    onValue: (v: number | null) => updateValue(h.id, v, derivedStatus(h, v)),
  });

  return (
    <div className="grid gap-6">
      <section aria-labelledby="progress-title" className="aurora relative overflow-hidden rounded-3xl border border-border bg-surface p-5 shadow-card sm:p-6">
        <div className="flex items-center gap-5 sm:gap-8">
          <ProgressRing value={percent} label={`Progreso de hoy: ${percent}%`}>
            <div className="text-center">
              <div className="tabular text-3xl font-bold tracking-tight">{percent}%</div>
              <div className="text-xs text-muted">hoy</div>
            </div>
          </ProgressRing>
          <div className="min-w-0 flex-1">
            <h2 id="progress-title" className="text-sm font-medium text-muted">
              Progreso
            </h2>
            <p className="tabular mt-1 text-3xl font-bold tracking-tight">
              {done} <span className="text-muted">/ {counted.length}</span>
            </p>
            <p className="text-sm text-muted">hábitos del día</p>
            <SyncStatus pending={pendingCount} saving={anySaving} />
          </div>
        </div>
      </section>

      {!editable ? (
        <p className="rounded-xl bg-surface-2 px-4 py-3 text-sm text-muted">
          Este día ya no es editable (sólo se pueden modificar los últimos 7 días).
        </p>
      ) : null}

      {required.length > 0 ? (
        <HabitSection title="Hoy toca" count={`${done}/${counted.length}`}>
          {required.map((h) => (
            <HabitCard key={h.id} {...cardProps(h)} />
          ))}
        </HabitSection>
      ) : (
        <p className="rounded-2xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted">
          Hoy no hay hábitos obligatorios. ¡Día de descanso! Puedes sumar puntos con los objetivos semanales.
        </p>
      )}

      {weekly.length > 0 ? (
        <HabitSection title="Objetivos semanales">
          {weekly.map((h) => (
            <HabitCard key={h.id} {...cardProps(h)} />
          ))}
        </HabitSection>
      ) : null}

      {others.length > 0 ? (
        <HabitSection title="Opcionales y otros días" subtitle="No cuentan para el % de hoy, pero suman XP.">
          {others.map((h) => (
            <HabitCard key={h.id} {...cardProps(h)} />
          ))}
        </HabitSection>
      ) : null}
    </div>
  );
}

function SyncStatus({ pending, saving }: { pending: number; saving: boolean }) {
  if (saving || pending > 0) {
    return (
      <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-muted" role="status" aria-live="polite">
        <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
        Guardando{pending > 1 ? ` ${pending} cambios` : ""}…
      </p>
    );
  }
  return (
    <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-success" role="status" aria-live="polite">
      <CircleCheck className="size-3.5" aria-hidden="true" />
      Todo guardado
    </p>
  );
}

function HabitSection({
  title,
  subtitle,
  count,
  children,
}: {
  title: string;
  subtitle?: string;
  count?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="grid gap-3">
      <div className="flex items-end justify-between px-1">
        <div>
          <h2 className="text-base font-semibold tracking-tight">{title}</h2>
          {subtitle ? <p className="text-xs text-muted">{subtitle}</p> : null}
        </div>
        {count ? <span className="tabular text-sm font-semibold text-muted">{count}</span> : null}
      </div>
      <ul className="grid gap-2.5 md:grid-cols-2">{children}</ul>
    </section>
  );
}

/** Estado que el servidor derivará de un valor: hecho al llegar al objetivo; si no, «no hecho aún». */
function derivedStatus(h: Pick<TrackerHabit, "target_value">, value: number | null): Status {
  if (value === null) return null;
  return h.target_value !== null && value >= Number(h.target_value) ? "done" : "missed";
}

function fmtNum(n: number): string {
  return n.toLocaleString("es-ES", { maximumFractionDigits: 2 });
}

const SAVE_LABEL: Record<SaveState, string> = {
  idle: "",
  saving: "Guardando…",
  saved: "Guardado ✓",
  retrying: "Sin conexión, reintentando…",
  error: "No se pudo guardar",
};

function HabitCard({
  habit,
  status,
  saveState,
  editable,
  onChange,
  value,
  onValue,
}: {
  habit: TrackerHabit;
  date: string;
  status: Status;
  saveState: SaveState;
  editable: boolean;
  onChange: (status: Status) => void;
  value: number | null;
  onValue: (value: number | null) => void;
}) {
  const numeric = habit.tracking_type !== "check" && habit.target_value !== null;
  const target = numeric ? Number(habit.target_value) : 0;
  const unitLabel = habit.tracking_type === "duration" ? "min" : habit.unit;
  const step = habit.tracking_type === "duration" ? 5 : target >= 100 ? 10 : 1;
  const done = status === "done";
  const weeklyDone = habit.frequency === "weekly_target" ? habit.weekDone + (done ? 1 : 0) : null;

  return (
    <li
      className={cn(
        "group relative flex gap-3 rounded-2xl border border-border bg-surface p-3.5 shadow-card transition-colors",
        done && "border-success/40 bg-success-soft/40",
        // Sin `opacity` en toda la tarjeta: crea una capa translúcida que corrompe el dibujado al hacer scroll en algunos móviles Android.
        status === "skipped" && "border-dashed bg-surface-2",
      )}
    >
      <span
        className="mt-0.5 grid size-11 shrink-0 place-items-center rounded-xl"
        style={{ backgroundColor: `${habit.color}22`, color: habit.color }}
      >
        <HabitIcon name={habit.icon} className="size-5" />
      </span>

      <div className="min-w-0 flex-1">
        <p className={cn("font-semibold leading-tight break-words", done && "text-success", status === "skipped" && "text-muted")}>{habit.name}</p>
        <p className="mt-0.5 text-xs text-muted">
          {[habit.goal, describeFrequency(habit)].filter(Boolean).join(" · ")}
          {weeklyDone !== null ? (
            <span className="tabular ml-1 font-semibold text-foreground">
              · {weeklyDone}/{habit.weekly_target} esta semana
            </span>
          ) : null}
        </p>
        {numeric ? (
          <div className="mt-2.5 grid gap-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={!editable || status === "skipped"}
                onClick={() => onValue(Math.max(0, (value ?? 0) - step))}
                aria-label={`Restar ${step} ${unitLabel} a ${habit.name}`}
                className="grid size-11 place-items-center rounded-xl border border-border bg-surface-2 transition-colors hover:border-primary active:scale-95 disabled:opacity-50"
              >
                <Minus className="size-4" aria-hidden="true" />
              </button>
              <input
                type="number"
                inputMode="decimal"
                min={0}
                step="any"
                disabled={!editable || status === "skipped"}
                value={value ?? ""}
                placeholder="0"
                aria-label={`${habit.name}: ${unitLabel} de hoy`}
                onChange={(e) => {
                  const raw = e.target.value;
                  if (raw === "") return onValue(null);
                  const n = Number(raw);
                  if (Number.isFinite(n) && n >= 0 && n <= 100000) onValue(Math.round(n * 100) / 100);
                }}
                className="tabular h-11 w-20 rounded-xl border [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none border-border bg-surface px-2 text-center text-base font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
              />
              <button
                type="button"
                disabled={!editable || status === "skipped"}
                onClick={() => onValue(Math.min(100000, (value ?? 0) + step))}
                aria-label={`Sumar ${step} ${unitLabel} a ${habit.name}`}
                className="grid size-11 place-items-center rounded-xl border border-border bg-surface-2 transition-colors hover:border-primary active:scale-95 disabled:opacity-50"
              >
                <Plus className="size-4" aria-hidden="true" />
              </button>
              <span className="tabular text-xs text-muted">
                / {fmtNum(target)} {unitLabel}
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuemin={0} aria-valuemax={target} aria-valuenow={Math.min(value ?? 0, target)} aria-label={`Progreso de ${habit.name}`}>
              <div className={cn("h-full rounded-full transition-[width] duration-300", done ? "bg-success" : "bg-primary")} style={{ width: `${Math.min(100, ((value ?? 0) / target) * 100)}%` }} />
            </div>
          </div>
        ) : null}
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <StatusChip
            label="No hecho"
            icon={<X />}
            active={status === "missed" && (!numeric || (value ?? 0) === 0)}
            disabled={!editable}
            tone="danger"
            onClick={() => {
              const active = status === "missed" && (!numeric || (value ?? 0) === 0);
              if (numeric) onValue(active ? null : 0);
              else onChange(active ? null : "missed");
            }}
          />
          <StatusChip
            label="No aplica"
            icon={<Minus />}
            active={status === "skipped"}
            disabled={!editable}
            tone="neutral"
            onClick={() => onChange(status === "skipped" ? null : "skipped")}
          />
          <span
            className={cn(
              "ml-auto text-[11px] font-medium",
              saveState === "saved" && "text-success",
              saveState === "error" && "text-danger",
              saveState === "retrying" && "text-warning",
              (saveState === "saving" || saveState === "idle") && "text-muted",
            )}
            aria-live="polite"
          >
            {saveState === "retrying" ? <CloudOff className="mr-1 inline size-3" aria-hidden="true" /> : null}
            {SAVE_LABEL[saveState]}
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => (numeric ? onValue(done ? null : target) : onChange(done ? null : "done"))}
        disabled={!editable}
        aria-pressed={done}
        aria-label={done ? `Desmarcar ${habit.name}` : `Marcar ${habit.name} como completado`}
        className={cn(
          "grid size-12 shrink-0 place-items-center self-center rounded-2xl border-2 transition-[background-color,border-color,color,transform] active:scale-90 disabled:cursor-not-allowed disabled:opacity-50",
          done
            ? "border-success bg-success text-white dark:text-background"
            : "border-border bg-surface-2 text-transparent hover:border-primary hover:text-primary/40",
        )}
      >
        <Check className="size-6" strokeWidth={3} aria-hidden="true" />
      </button>
    </li>
  );
}

function StatusChip({
  label,
  icon,
  active,
  disabled,
  tone,
  onClick,
}: {
  label: string;
  icon: React.ReactNode;
  active: boolean;
  disabled: boolean;
  tone: "danger" | "neutral";
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={cn(
        "inline-flex h-8 items-center gap-1 rounded-full border border-border px-2.5 text-xs font-medium text-muted transition-colors hover:text-foreground disabled:opacity-50 [&_svg]:size-3.5",
        active && tone === "danger" && "border-danger/40 bg-danger-soft text-danger hover:text-danger",
        active && tone === "neutral" && "border-foreground/20 bg-surface-2 text-foreground",
      )}
    >
      {icon}
      {label}
    </button>
  );
}
