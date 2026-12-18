/** Equilibrio entre actividad y descanso. Sólo describe; nunca empuja a entrenar más. */
import { addDays, type IsoDate } from "./dates";

export type BalanceTone = "rest" | "ok" | "gentle";

export type WeeklyBalance = {
  sessions: number;
  activeDays: number;
  restDays: number;
  /** Días seguidos entrenando hasta hoy (0 si hoy no hay entreno). */
  streakDays: number;
  tone: BalanceTone;
  message: string;
  /** Sesiones por cada una de las últimas 4 semanas, de más antigua a actual. */
  weeks: number[];
};

/** Últimos 7 días (hoy incluido) + 4 semanas de contexto, a partir de las fechas de entreno. */
export function weeklyBalance(workoutDates: IsoDate[], today: IsoDate): WeeklyBalance {
  const set = new Map<IsoDate, number>();
  for (const d of workoutDates) set.set(d, (set.get(d) ?? 0) + 1);
  const from = addDays(today, -6);
  let sessions = 0;
  let activeDays = 0;
  for (let i = 0; i < 7; i++) {
    const n = set.get(addDays(from, i)) ?? 0;
    sessions += n;
    if (n > 0) activeDays++;
  }
  let streakDays = 0;
  while (set.has(addDays(today, -streakDays))) streakDays++;
  const weeks = [3, 2, 1, 0].map((w) => {
    let n = 0;
    for (let i = 0; i < 7; i++) n += set.get(addDays(today, -w * 7 - i)) ?? 0;
    return n;
  });
  const restDays = 7 - activeDays;

  let tone: BalanceTone = "ok";
  let message = `${activeDays} ${activeDays === 1 ? "día activo" : "días activos"} y ${restDays} de descanso esta semana. Buen equilibrio.`;
  if (streakDays >= 5 || activeDays >= 6) {
    tone = "rest";
    message = "Llevas muchos días seguidos. El descanso también es entrenamiento: hoy o mañana, un día libre te hará progresar mejor.";
  } else if (activeDays === 0) {
    tone = "gentle";
    message = "Semana sin entrenos. Sin presión: cuando te apetezca, una sesión corta ya cuenta.";
  }
  return { sessions, activeDays, restDays, streakDays, tone, message, weeks };
}
