import { describe, expect, it } from "vitest";
import { parseRoutineText, readRoutineExercises, routineToText } from "./routines";

describe("parseRoutineText", () => {
  it("lee ejercicio, series y repeticiones", () => {
    const r = parseRoutineText("Press banca 4x8-10\nSentadilla 5 x 5\nDominadas");
    expect(r).toEqual({
      ok: true,
      exercises: [
        { name: "Press banca", sets: 4, reps: "8-10" },
        { name: "Sentadilla", sets: 5, reps: "5" },
        { name: "Dominadas", sets: 3, reps: "10" },
      ],
    });
  });
  it("rechaza vacío, demasiadas series y nombres largos", () => {
    expect(parseRoutineText("  \n ").ok).toBe(false);
    expect(parseRoutineText("Curl 40x10").ok).toBe(false);
    expect(parseRoutineText("x".repeat(61)).ok).toBe(false);
  });
  it("ida y vuelta texto ↔ ejercicios", () => {
    const text = "Remo 3x12\nPress militar 4x6-8";
    const r = parseRoutineText(text);
    expect(r.ok && routineToText(r.exercises)).toBe(text);
  });
});

describe("readRoutineExercises", () => {
  it("no se fía del formato guardado", () => {
    expect(readRoutineExercises("nope")).toEqual([]);
    expect(readRoutineExercises([null, { name: "" }, { name: "Remo", sets: 99, reps: 5 }])).toEqual([{ name: "Remo", sets: 30, reps: "10" }]);
  });
});
