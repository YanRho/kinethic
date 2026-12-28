import { describe, expect, it } from "vitest";
import { builtInExercises } from "./exercise-catalog";

describe("built-in exercise catalog", () => {
  const exercises = Object.values(builtInExercises);

  it("has a substantial library of common gym exercises", () => {
    expect(exercises.length).toBeGreaterThanOrEqual(40);
  });

  it("leans heavily on machine and cable equipment for beginners", () => {
    const machineOrCable = exercises.filter(
      (exercise) =>
        exercise.equipment === "Machine" ||
        exercise.equipment === "Cable Machine" ||
        exercise.equipment === "Smith Machine",
    );
    expect(machineOrCable.length).toBeGreaterThanOrEqual(25);
  });

  it("keeps the starter-workout exercise ids available", () => {
    for (const slug of [
      "leg-press",
      "machine-chest-press",
      "seated-cable-row",
      "leg-extension",
    ]) {
      expect(builtInExercises[`builtin:${slug}`]).toBeDefined();
    }
  });

  it("has unique ids", () => {
    const ids = exercises.map((exercise) => exercise.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("every exercise has a valid tracking type and non-empty name", () => {
    for (const exercise of exercises) {
      expect(exercise.name.trim().length).toBeGreaterThan(0);
      expect(["weight_reps", "reps", "duration"]).toContain(
        exercise.trackingType,
      );
    }
  });
});
