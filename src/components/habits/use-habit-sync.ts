"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { setHabitProgress, setHabitStatus } from "@/app/actions/tracking";
import type { HabitLogStatus } from "@/lib/database.types";
import type { ActionResult } from "@/lib/errors";

export type SaveState = "idle" | "saving" | "saved" | "retrying" | "error";
type Status = HabitLogStatus | null;

/** Operaciones de guardado; por defecto las reales. Una página de pruebas puede inyectar unas simuladas. */
export type SyncApi = {
  setHabitStatus: (i: { habitId: string; date: string; status: Status }) => Promise<ActionResult<{ status: Status }>>;
  setHabitProgress: (i: { habitId: string; date: string; value: number | null }) => Promise<ActionResult<{ status: Status; value: number | null }>>;
};
const REAL_API: SyncApi = { setHabitStatus, setHabitProgress };

const RETRY_DELAYS = [1000, 2000, 4000, 8000, 15000];

/**
 * Sincroniza el estado de cada hábito con la BD:
 *  - Optimistic UI: el cambio se ve al instante.
 *  - Sólo se marca "Guardado" cuando el servidor confirma.
 *  - Errores de red: reintento con backoff y al recuperar la conexión.
 *  - Errores de validación/permisos: se revierte al último estado confirmado.
 *  - Varios clics seguidos: sólo se envía el último estado deseado.
 */
export function useHabitSync(date: string, initial: Record<string, Status>, initialValues: Record<string, number | null> = {}, api: SyncApi = REAL_API) {
  const [statuses, setStatuses] = useState<Record<string, Status>>(initial);
  const [values, setValues] = useState<Record<string, number | null>>(initialValues);
  const confirmedValues = useRef<Record<string, number | null>>({ ...initialValues });
  const wantedValues = useRef<Record<string, number | null>>({ ...initialValues });
  const valueTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const valueAttempts = useRef<Record<string, number>>({});
  const valueInFlight = useRef<Set<string>>(new Set());
  const sendValueRef = useRef<(habitId: string) => void>(() => {});
  const [saveStates, setSaveStates] = useState<Record<string, SaveState>>({});
  const confirmed = useRef<Record<string, Status>>({ ...initial });
  const desired = useRef<Record<string, Status>>({ ...initial });
  const inFlight = useRef<Set<string>>(new Set());
  const attempts = useRef<Record<string, number>>({});
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const [pendingCount, setPendingCount] = useState(0);
  // Referencia estable para reintentos programados (evita auto-referencias en useCallback).
  const flushRef = useRef<(habitId: string) => void>(() => {});

  const refreshPending = useCallback(() => {
    const ids = Object.keys(desired.current).filter((id) => desired.current[id] !== confirmed.current[id]);
    setPendingCount(ids.length);
  }, []);

  const setSaveState = useCallback((habitId: string, state: SaveState) => {
    setSaveStates((prev) => ({ ...prev, [habitId]: state }));
  }, []);

  const flush = useCallback(
    async (habitId: string) => {
      if (inFlight.current.has(habitId)) return;
      const target = desired.current[habitId] ?? null;
      if (target === (confirmed.current[habitId] ?? null)) {
        setSaveState(habitId, "saved");
        refreshPending();
        return;
      }
      inFlight.current.add(habitId);
      setSaveState(habitId, attempts.current[habitId] ? "retrying" : "saving");
      try {
        const res = await api.setHabitStatus({ habitId, date, status: target });
        if (res.ok) {
          confirmed.current[habitId] = target;
          attempts.current[habitId] = 0;
          setSaveState(habitId, "saved");
        } else {
          // Error definitivo (validación, permisos, fecha no editable): revertir.
          desired.current[habitId] = confirmed.current[habitId] ?? null;
          setStatuses((prev) => ({ ...prev, [habitId]: confirmed.current[habitId] ?? null }));
          setSaveState(habitId, "error");
          toast.error(res.error);
        }
      } catch {
        // Error de red: reintentar con backoff.
        const n = (attempts.current[habitId] ?? 0) + 1;
        attempts.current[habitId] = n;
        setSaveState(habitId, "retrying");
        const delay = RETRY_DELAYS[Math.min(n - 1, RETRY_DELAYS.length - 1)];
        clearTimeout(timers.current[habitId]);
        timers.current[habitId] = setTimeout(() => flushRef.current(habitId), delay);
      } finally {
        inFlight.current.delete(habitId);
        refreshPending();
      }
      // Si el usuario cambió de idea mientras se guardaba, enviar el último estado.
      if (desired.current[habitId] !== confirmed.current[habitId] && !attempts.current[habitId]) {
        flushRef.current(habitId);
      }
    },
    [api, date, refreshPending, setSaveState],
  );

  useEffect(() => {
    flushRef.current = (habitId: string) => void flush(habitId);
  }, [flush]);

  /** Progreso numérico (minutos/cantidad): el servidor deriva el estado; aquí se anticipa para que la UI responda al instante. */
  const sendValue = useCallback(
    async (habitId: string) => {
      if (valueInFlight.current.has(habitId)) return;
      const sent = wantedValues.current[habitId] ?? null;
      valueInFlight.current.add(habitId);
      setSaveState(habitId, valueAttempts.current[habitId] ? "retrying" : "saving");
      try {
        const res = await api.setHabitProgress({ habitId, date, value: sent });
        if (res.ok) {
          confirmedValues.current[habitId] = res.data.value;
          confirmed.current[habitId] = res.data.status;
          valueAttempts.current[habitId] = 0;
          setSaveState(habitId, "saved");
        } else {
          wantedValues.current[habitId] = confirmedValues.current[habitId] ?? null;
          desired.current[habitId] = confirmed.current[habitId] ?? null;
          setValues((prev) => ({ ...prev, [habitId]: confirmedValues.current[habitId] ?? null }));
          setStatuses((prev) => ({ ...prev, [habitId]: confirmed.current[habitId] ?? null }));
          setSaveState(habitId, "error");
          toast.error(res.error);
        }
      } catch {
        const n = (valueAttempts.current[habitId] ?? 0) + 1;
        valueAttempts.current[habitId] = n;
        setSaveState(habitId, "retrying");
        clearTimeout(valueTimers.current[habitId]);
        valueTimers.current[habitId] = setTimeout(() => sendValueRef.current(habitId), RETRY_DELAYS[Math.min(n - 1, RETRY_DELAYS.length - 1)]);
      } finally {
        valueInFlight.current.delete(habitId);
        refreshPending();
      }
      if (!valueAttempts.current[habitId] && (wantedValues.current[habitId] ?? null) !== (confirmedValues.current[habitId] ?? null)) {
        sendValueRef.current(habitId);
      }
    },
    [api, date, refreshPending, setSaveState],
  );

  useEffect(() => {
    sendValueRef.current = (habitId: string) => void sendValue(habitId);
  }, [sendValue]);

  const updateValue = useCallback(
    (habitId: string, value: number | null, derived: Status) => {
      wantedValues.current[habitId] = value;
      desired.current[habitId] = derived;
      setValues((prev) => ({ ...prev, [habitId]: value }));
      setStatuses((prev) => ({ ...prev, [habitId]: derived }));
      refreshPending();
      clearTimeout(valueTimers.current[habitId]);
      valueAttempts.current[habitId] = 0;
      valueTimers.current[habitId] = setTimeout(() => sendValueRef.current(habitId), 450);
    },
    [refreshPending],
  );

  const update = useCallback(
    (habitId: string, status: Status) => {
      desired.current[habitId] = status;
      if (status === "skipped") {
        // «No aplica» borra el valor en servidor (set_habit_status): reflejarlo aquí.
        wantedValues.current[habitId] = null;
        confirmedValues.current[habitId] = null;
        setValues((prev) => ({ ...prev, [habitId]: null }));
      }
      setStatuses((prev) => ({ ...prev, [habitId]: status }));
      refreshPending();
      void flush(habitId);
    },
    [flush, refreshPending],
  );

  // Al volver la conexión, reintentar todo lo pendiente.
  useEffect(() => {
    const onOnline = () => {
      for (const id of Object.keys(desired.current)) {
        if (desired.current[id] === confirmed.current[id]) continue;
        if ((wantedValues.current[id] ?? null) !== (confirmedValues.current[id] ?? null)) {
          clearTimeout(valueTimers.current[id]);
          valueAttempts.current[id] = 0;
          sendValueRef.current(id);
        } else {
          clearTimeout(timers.current[id]);
          void flush(id);
        }
      }
    };
    window.addEventListener("online", onOnline);
    const currentTimers = timers.current;
    const currentValueTimers = valueTimers.current;
    return () => {
      window.removeEventListener("online", onOnline);
      for (const t of [...Object.values(currentTimers), ...Object.values(currentValueTimers)]) clearTimeout(t);
    };
  }, [flush]);

  // Avisar antes de cerrar si hay cambios sin confirmar.
  useEffect(() => {
    if (pendingCount === 0) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [pendingCount]);

  return { statuses, values, saveStates, update, updateValue, pendingCount };
}
