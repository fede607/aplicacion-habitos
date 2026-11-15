import { describe, expect, it } from "vitest";
import {
  buildPayload,
  describeSets,
  exerciseNames,
  flattenPayload,
  groupRows,
  lastTimeByExercise,
  parseReps,
  parseWeight,
  planToDrafts,
  summarizeDrafts,
  summarizeRows,
  type ExerciseDraft,
} from "./workout-sets";

const ex = (name: string, sets: [string, string][]): ExerciseDraft => ({
  id: name,
  name,
  sets: sets.map(([reps, weight], i) => ({ id: `${name}${i}`, reps, weight })),
});

describe("parseWeight / parseReps", () => {
  it.each([
    ["42,5", 42.5],
    ["42.5", 42.5],
    ["40", 40],
    ["", null],
    ["  ", null],
  ])("peso %s -> %s", (input, expected) => expect(parseWeight(input)).toBe(expected));

  it.each(["abc", "42,55", "1000", "-5", "4 0"])("peso no válido %s", (input) => expect(parseWeight(input)).toBeNaN());

  it.each([
    ["10", 10],
    ["", null],
    ["999", 999],
  ])("reps %s -> %s", (input, expected) => expect(parseReps(input)).toBe(expected));

  it.each(["0", "1000", "a", "1,5", "-3"])("reps no válidas %s", (input) => expect(parseReps(input)).toBeNaN());
});

describe("buildPayload", () => {
  it("convierte lo escrito y salta filas y ejercicios vacíos", () => {
    const res = buildPayload([ex("  Sentadilla ", [["10", "40"], ["", ""], ["8", "42,5"]]), ex("Vacío", [["", ""]]), ex("Dominadas", [["12", ""]])]);
    expect(res).toEqual({
      ok: true,
      exercises: [
        { name: "Sentadilla", sets: [{ reps: 10, weightKg: 40 }, { reps: 8, weightKg: 42.5 }] },
        { name: "Dominadas", sets: [{ reps: 12, weightKg: null }] },
      ],
    });
  });

  it("explica qué falta", () => {
    expect(buildPayload([ex("Press", [["", "50"]])])).toMatchObject({ ok: false, error: expect.stringContaining("Faltan las repeticiones de la serie 1 de «Press»") });
    expect(buildPayload([ex("", [["10", "20"]])])).toMatchObject({ ok: false, error: expect.stringContaining("nombre del ejercicio 1") });
    expect(buildPayload([ex("Press", [["10", "abc"]])])).toMatchObject({ ok: false, error: expect.stringContaining("Kilos no válidos") });
    expect(buildPayload([ex("Press", [["0", "20"]])])).toMatchObject({ ok: false, error: expect.stringContaining("Repeticiones no válidas") });
  });

  it("no guarda nada si todo está vacío (sirve para borrar todas las series)", () => {
    expect(buildPayload([ex("", [["", ""]])])).toEqual({ ok: true, exercises: [] });
  });
});

describe("flattenPayload / groupRows", () => {
  it("numera ejercicios y series desde el servidor y vuelve a agruparse igual", () => {
    const rows = flattenPayload([
      { name: "Sentadilla", sets: [{ reps: 10, weightKg: 40 }, { reps: 8, weightKg: 42.54 }] },
      { name: "Plancha", sets: [{ reps: 45, weightKg: null }] },
    ]);
    expect(rows).toEqual([
      { exercise: "Sentadilla", exercise_pos: 0, set_no: 1, reps: 10, weight_kg: 40 },
      { exercise: "Sentadilla", exercise_pos: 0, set_no: 2, reps: 8, weight_kg: 42.5 },
      { exercise: "Plancha", exercise_pos: 1, set_no: 1, reps: 45, weight_kg: null },
    ]);
    const back = groupRows([...rows].reverse());
    expect(back.map((e) => e.name)).toEqual(["Sentadilla", "Plancha"]);
    expect(back[0].sets.map((s) => [s.reps, s.weight])).toEqual([["10", "40"], ["8", "42,5"]]);
    expect(back[1].sets[0].weight).toBe("");
  });
});

describe("summarize", () => {
  it("cuenta ejercicios distintos, series, reps y volumen", () => {
    expect(
      summarizeRows([
        { exercise: "Sentadilla", reps: 10, weight_kg: 40 },
        { exercise: "sentadilla ", reps: 8, weight_kg: 42.5 },
        { exercise: "Plancha", reps: 45, weight_kg: null },
      ]),
    ).toEqual({ exercises: 2, sets: 3, reps: 63, volumeKg: 740 });
  });

  it("en directo ignora lo que todavía no es válido", () => {
    expect(summarizeDrafts([ex("Press", [["10", "50"], ["x", "20"], ["", ""]])])).toEqual({ exercises: 1, sets: 1, reps: 10, volumeKg: 500 });
  });
});

describe("describeSets", () => {
  it("agrupa series seguidas e iguales", () => {
    expect(
      describeSets([
        { reps: 10, weight_kg: 40 },
        { reps: 10, weight_kg: 40 },
        { reps: 10, weight_kg: 40 },
        { reps: 8, weight_kg: 42.5 },
      ]),
    ).toBe("3×10 · 40 kg / 1×8 · 42,5 kg");
    expect(describeSets([{ reps: 12, weight_kg: null }])).toBe("1×12");
  });
});

describe("lastTimeByExercise", () => {
  const history = [
    { workout_id: "a", exercise: "Sentadilla", exercise_pos: 0, set_no: 1, reps: 10, weight_kg: 40 },
    { workout_id: "a", exercise: "Sentadilla", exercise_pos: 0, set_no: 2, reps: 10, weight_kg: 40 },
    { workout_id: "b", exercise: "sentadilla", exercise_pos: 0, set_no: 1, reps: 8, weight_kg: 45 },
    { workout_id: "c", exercise: "Sentadilla", exercise_pos: 0, set_no: 1, reps: 5, weight_kg: 60 }, // futuro
    { workout_id: "cur", exercise: "Sentadilla", exercise_pos: 0, set_no: 1, reps: 1, weight_kg: 99 }, // el actual
  ];
  const dates = { a: "2026-11-01", b: "2026-11-08", c: "2026-11-20", cur: "2026-11-15" };

  it("toma el entreno anterior más reciente y no el actual ni los futuros", () => {
    const res = lastTimeByExercise(history, dates, "cur", "2026-11-15");
    expect(res["sentadilla"]).toEqual({ date: "2026-11-08", text: "1×8 · 45 kg" });
  });

  it("sin historial, nada", () => {
    expect(lastTimeByExercise([], {}, "cur", "2026-11-15")).toEqual({});
  });
});

describe("exerciseNames / planToDrafts", () => {
  it("nombres sin repetir, conservando el primero visto", () => {
    expect(exerciseNames([{ exercise: "Press banca" }, { exercise: "press  banca " }, { exercise: "Remo" }])).toEqual(["Press banca", "Remo"]);
  });

  it("el plan se convierte en filas vacías con el objetivo en gris", () => {
    const d = planToDrafts([{ name: "Sentadilla", sets: 4, reps: "8-10" }, { name: "Plancha", sets: 3, reps: "45 s" }]);
    expect(d).toHaveLength(2);
    expect(d[0].sets).toHaveLength(4);
    expect(d[0].targetReps).toBe("8-10");
    expect(d[0].sets.every((s) => s.reps === "" && s.weight === "")).toBe(true);
  });
});
