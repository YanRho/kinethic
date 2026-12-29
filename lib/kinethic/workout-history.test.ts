import { describe, expect, it } from "vitest";
import { SessionExercise, WorkoutSession } from "./domain";
import { countCompletedSets, getPersonalRecordWeight } from "./workout-history";

const session = (
  weight: number,
  weightUnit: "lb" | "kg" = "lb",
  completed = true,
): WorkoutSession => ({
  id: crypto.randomUUID(),
  profileId: "profile-1",
  workoutId: "workout-1",
  workoutName: "Workout",
  startedAt: "2026-01-01T00:00:00.000Z",
  completedAt: completed ? "2026-01-01T01:00:00.000Z" : null,
  currentExerciseIndex: 1,
  restEndsAt: null,
  exercises: [
    {
      id: crypto.randomUUID(),
      templateExerciseId: "template-1",
      exerciseId: "exercise-1",
      exerciseName: "Exercise",
      target: { kind: "exact", reps: 8 },
      restSeconds: 60,
      weightUnit,
      trackingType: "weight_reps",
      sets: [
        {
          setNumber: 1,
          actualWeight: weight,
          completedAt: "2026-01-01T00:10:00.000Z",
        },
      ],
    },
  ],
});

describe("countCompletedSets", () => {
  it("counts completed sets across strength, bodyweight and timed exercises but excludes free-text 'other' logs", () => {
    const completedSet = (setNumber: number): SessionExercise["sets"][number] => ({
      setNumber,
      completedAt: "2026-01-01T00:10:00.000Z",
    });

    const strength: SessionExercise = {
      id: crypto.randomUUID(),
      templateExerciseId: "template-1",
      exerciseId: "exercise-1",
      exerciseName: "Bench Press",
      target: { kind: "exact", reps: 8 },
      restSeconds: 90,
      weightUnit: "lb",
      trackingType: "weight_reps",
      sets: [completedSet(1), completedSet(2), completedSet(3)],
    };
    const bodyweight: SessionExercise = {
      id: crypto.randomUUID(),
      templateExerciseId: "template-2",
      exerciseId: "exercise-2",
      exerciseName: "Push-ups",
      target: { kind: "exact", reps: 15 },
      restSeconds: 60,
      weightUnit: "lb",
      trackingType: "reps",
      sets: [completedSet(1), completedSet(2), completedSet(3)],
    };
    const timed: SessionExercise = {
      id: crypto.randomUUID(),
      templateExerciseId: "template-3",
      exerciseId: "exercise-3",
      exerciseName: "Plank",
      target: { kind: "exact", reps: 0 },
      restSeconds: 45,
      weightUnit: "lb",
      trackingType: "duration",
      targetDurationSeconds: 60,
      sets: [completedSet(1), completedSet(2), completedSet(3)],
    };
    const freeTextLog: SessionExercise = {
      id: crypto.randomUUID(),
      templateExerciseId: "template-4",
      exerciseId: "exercise-4",
      exerciseName: "Evening Walk",
      target: { kind: "exact", reps: 0 },
      restSeconds: 0,
      weightUnit: "lb",
      trackingType: "other",
      sets: [
        {
          setNumber: 1,
          completedAt: "2026-01-01T00:10:00.000Z",
          actualNote: "Walked 2 miles",
        },
      ],
    };

    const session: WorkoutSession = {
      id: crypto.randomUUID(),
      profileId: "profile-1",
      workoutId: "workout-1",
      workoutName: "Full Body",
      startedAt: "2026-01-01T00:00:00.000Z",
      completedAt: "2026-01-01T01:00:00.000Z",
      currentExerciseIndex: 4,
      restEndsAt: null,
      exercises: [strength, bodyweight, timed, freeTextLog],
    };

    expect(countCompletedSets(session)).toBe(9);
  });
});

describe("getPersonalRecordWeight", () => {
  it("uses the highest completed weight and converts it to the target unit", () => {
    const sessions = [session(200), session(100, "kg"), session(300, "lb", false)];

    expect(
      getPersonalRecordWeight(sessions, "profile-1", "exercise-1", "lb"),
    ).toBe(220.5);
    expect(
      getPersonalRecordWeight(sessions, "profile-1", "exercise-1", "kg"),
    ).toBe(100);
  });
});
