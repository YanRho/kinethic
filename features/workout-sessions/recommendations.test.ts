import { describe, expect, it } from "vitest";
import { SessionExercise } from "@/lib/kinethic/domain";
import {
  formatPreviousPerformance,
  getExerciseRecommendation,
  getPreviousExercise,
} from "./recommendations";

const baseExercise = (
  overrides: Partial<SessionExercise>,
): SessionExercise => ({
  id: "session-exercise-1",
  templateExerciseId: "template-1",
  exerciseId: "exercise-1",
  exerciseName: "Exercise",
  target: { kind: "exact", reps: 10 },
  restSeconds: 60,
  weightUnit: "lb",
  trackingType: "weight_reps",
  sets: [],
  ...overrides,
});

describe("free-text 'other' tracking", () => {
  it("never produces a structured overload recommendation", () => {
    const previousSession = {
      id: "session-1",
      profileId: "profile-1",
      workoutId: "workout-1",
      workoutName: "Workout",
      startedAt: "2026-01-01T00:00:00.000Z",
      completedAt: "2026-01-01T01:00:00.000Z",
      currentExerciseIndex: 0,
      restEndsAt: null,
      exercises: [
        baseExercise({
          trackingType: "other",
          sets: [
            {
              setNumber: 1,
              completedAt: "2026-01-01T00:10:00.000Z",
              actualNote: "Ran 2 miles in 18 minutes",
            },
          ],
        }),
      ],
    };
    const currentExercise = baseExercise({ trackingType: "other", sets: [] });

    expect(
      getExerciseRecommendation(currentExercise, [previousSession]),
    ).toBeNull();
  });

  it("formats previous performance as the logged free text", () => {
    const exercise = baseExercise({
      trackingType: "other",
      sets: [
        { setNumber: 1, completedAt: "2026-01-01T00:10:00.000Z", actualNote: "Ran 2 miles" },
        { setNumber: 2, completedAt: "2026-01-01T00:20:00.000Z" },
      ],
    });

    expect(formatPreviousPerformance(exercise)).toBe("Ran 2 miles / –");
  });

  it("only counts a completed 'other' set as recorded performance when it has text", () => {
    const previousSession = {
      id: "session-1",
      profileId: "profile-1",
      workoutId: "workout-1",
      workoutName: "Workout",
      startedAt: "2026-01-01T00:00:00.000Z",
      completedAt: "2026-01-01T01:00:00.000Z",
      currentExerciseIndex: 0,
      restEndsAt: null,
      exercises: [
        baseExercise({
          trackingType: "other",
          sets: [{ setNumber: 1, completedAt: "2026-01-01T00:10:00.000Z" }],
        }),
      ],
    };
    const currentExercise = baseExercise({ trackingType: "other", sets: [] });

    expect(getPreviousExercise(currentExercise, [previousSession])).toBeNull();
  });
});

describe("existing tracking types are unaffected", () => {
  it("still recommends increasing weight once every set reaches the top rep target", () => {
    const previousSession = {
      id: "session-1",
      profileId: "profile-1",
      workoutId: "workout-1",
      workoutName: "Workout",
      startedAt: "2026-01-01T00:00:00.000Z",
      completedAt: "2026-01-01T01:00:00.000Z",
      currentExerciseIndex: 0,
      restEndsAt: null,
      exercises: [
        baseExercise({
          trackingType: "weight_reps",
          target: { kind: "range", min: 8, max: 12 },
          sets: [
            {
              setNumber: 1,
              actualReps: 12,
              actualWeight: 100,
              completedAt: "2026-01-01T00:10:00.000Z",
            },
          ],
        }),
      ],
    };
    const currentExercise = baseExercise({
      trackingType: "weight_reps",
      target: { kind: "range", min: 8, max: 12 },
      sets: [],
    });

    expect(
      getExerciseRecommendation(currentExercise, [previousSession])?.kind,
    ).toBe("increase");
  });
});
