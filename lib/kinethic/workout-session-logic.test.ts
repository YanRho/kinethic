import { describe, expect, it } from "vitest";
import { SessionExercise, WorkoutSession } from "./domain";
import {
  advanceCompletedOtherExercise,
  logOtherExerciseEntry,
  skipCurrentExercise,
} from "./workout-session-logic";

function otherExercise(
  overrides: Partial<SessionExercise> = {},
): SessionExercise {
  return {
    id: "session-exercise-1",
    templateExerciseId: "template-1",
    exerciseId: "custom:evening-walk",
    exerciseName: "Evening Walk",
    target: { kind: "exact", reps: 0 },
    restSeconds: 0,
    weightUnit: "lb",
    trackingType: "other",
    sets: [{ setNumber: 1 }],
    ...overrides,
  };
}

function strengthExercise(): SessionExercise {
  return {
    id: "session-exercise-2",
    templateExerciseId: "template-2",
    exerciseId: "builtin:leg-press",
    exerciseName: "Leg Press",
    target: { kind: "exact", reps: 10 },
    restSeconds: 90,
    weightUnit: "lb",
    trackingType: "weight_reps",
    sets: [{ setNumber: 1 }, { setNumber: 2 }, { setNumber: 3 }],
  };
}

function session(
  exercises: SessionExercise[],
  currentExerciseIndex = 0,
): WorkoutSession {
  return {
    id: "session-1",
    profileId: "profile-1",
    workoutId: "workout-1",
    workoutName: "Mixed Workout",
    startedAt: "2026-01-01T00:00:00.000Z",
    completedAt: null,
    currentExerciseIndex,
    restEndsAt: null,
    exercises,
  };
}

describe("logOtherExerciseEntry", () => {
  it("completes a fresh 'other' exercise with the trimmed note, without advancing to the next exercise", () => {
    const initial = session([otherExercise()]);

    const result = logOtherExerciseEntry(initial, "  Ran 2 miles  ");

    expect(result.exercises[0].sets[0].actualNote).toBe("Ran 2 miles");
    expect(result.exercises[0].sets[0].completedAt).toBeTruthy();
    expect(result.currentExerciseIndex).toBe(0);
  });

  it("editing a logged entry updates the note but preserves the original completion timestamp", () => {
    const logged = logOtherExerciseEntry(
      session([otherExercise()]),
      "Ran 2 miles",
    );
    const originalCompletedAt = logged.exercises[0].sets[0].completedAt;

    const edited = logOtherExerciseEntry(logged, "Ran 3 miles instead");

    expect(edited.exercises[0].sets[0].actualNote).toBe(
      "Ran 3 miles instead",
    );
    expect(edited.exercises[0].sets[0].completedAt).toBe(originalCompletedAt);
  });

  it("rejects empty or whitespace-only input, leaving the session unchanged", () => {
    const initial = session([otherExercise()]);

    expect(logOtherExerciseEntry(initial, "   ")).toBe(initial);
    expect(logOtherExerciseEntry(initial, "")).toBe(initial);
  });

  it("does not clear a previously saved log when a later edit attempt is blank (equivalent to cancelling with empty input)", () => {
    const logged = logOtherExerciseEntry(
      session([otherExercise()]),
      "Ran 2 miles",
    );

    const result = logOtherExerciseEntry(logged, "   ");

    expect(result).toBe(logged);
    expect(result.exercises[0].sets[0].actualNote).toBe("Ran 2 miles");
  });

  it("does not apply to non-'other' tracking types", () => {
    const initial = session([strengthExercise()]);

    const result = logOtherExerciseEntry(initial, "Felt strong");

    expect(result).toBe(initial);
  });
});

describe("skipCurrentExercise", () => {
  it("skips an unlogged 'other' exercise and advances to the next one", () => {
    const initial = session([otherExercise(), strengthExercise()]);

    const result = skipCurrentExercise(initial);

    expect(result.exercises[0].skippedAt).toBeTruthy();
    expect(result.exercises[0].sets[0].completedAt).toBeUndefined();
    expect(result.currentExerciseIndex).toBe(1);
  });

  it("refuses to skip a logged 'other' exercise, preserving its saved log and completion timestamp", () => {
    const logged = logOtherExerciseEntry(
      session([otherExercise(), strengthExercise()]),
      "Ran 2 miles",
    );
    const originalCompletedAt = logged.exercises[0].sets[0].completedAt;

    const result = skipCurrentExercise(logged);

    // Same reference, not just equal: callers (saveSession) rely on this to
    // detect a guarded no-op and skip writing an identical session under a
    // bumped version.
    expect(result).toBe(logged);
    expect(result.exercises[0].skippedAt).toBeUndefined();
    expect(result.exercises[0].sets[0].actualNote).toBe("Ran 2 miles");
    expect(result.exercises[0].sets[0].completedAt).toBe(originalCompletedAt);
    expect(result.currentExerciseIndex).toBe(0);
  });

  it("keeps completed and skipped mutually exclusive: a logged exercise can still advance via Edit log/Next exercise instead", () => {
    const logged = logOtherExerciseEntry(session([otherExercise()]), "Done");

    const skipAttempt = skipCurrentExercise(logged);
    expect(skipAttempt.exercises[0].skippedAt).toBeUndefined();
    expect(skipAttempt.exercises[0].sets[0].completedAt).toBeTruthy();

    const advanced = advanceCompletedOtherExercise(skipAttempt);
    expect(advanced.currentExerciseIndex).toBe(1);
    expect(advanced.exercises[0].skippedAt).toBeUndefined();
    expect(advanced.exercises[0].sets[0].completedAt).toBeTruthy();
  });

  it("still allows skipping a non-'other' exercise that has not finished all of its sets", () => {
    const partial = session([
      {
        ...strengthExercise(),
        sets: [
          { setNumber: 1, completedAt: "2026-01-01T00:10:00.000Z" },
          { setNumber: 2 },
          { setNumber: 3 },
        ],
      },
    ]);

    const result = skipCurrentExercise(partial);

    expect(result.exercises[0].skippedAt).toBeTruthy();
    expect(result.currentExerciseIndex).toBe(1);
  });

  it("refuses to skip any exercise whose sets are already all completed, not just 'other'", () => {
    const allSetsComplete = session([
      {
        ...strengthExercise(),
        sets: [
          { setNumber: 1, completedAt: "2026-01-01T00:10:00.000Z" },
          { setNumber: 2, completedAt: "2026-01-01T00:11:00.000Z" },
          { setNumber: 3, completedAt: "2026-01-01T00:12:00.000Z" },
        ],
      },
    ]);

    const result = skipCurrentExercise(allSetsComplete);

    expect(result).toBe(allSetsComplete);
    expect(result.exercises[0].skippedAt).toBeUndefined();
  });
});

describe("advanceCompletedOtherExercise", () => {
  it("advances to the next exercise once the current 'other' exercise is logged", () => {
    const logged = logOtherExerciseEntry(
      session([otherExercise(), strengthExercise()]),
      "Ran 2 miles",
    );

    const result = advanceCompletedOtherExercise(logged);

    expect(result.currentExerciseIndex).toBe(1);
    expect(result.restEndsAt).toBeNull();
  });

  it("is a no-op if the current 'other' exercise has not been logged yet", () => {
    const initial = session([otherExercise(), strengthExercise()]);

    const result = advanceCompletedOtherExercise(initial);

    expect(result).toBe(initial);
  });

  it("is a no-op for non-'other' tracking types", () => {
    const initial = session([strengthExercise()]);

    const result = advanceCompletedOtherExercise(initial);

    expect(result).toBe(initial);
  });

  it("advancing past the final exercise leaves the session ready to finish normally", () => {
    const logged = logOtherExerciseEntry(session([otherExercise()]), "Done");

    const result = advanceCompletedOtherExercise(logged);

    // currentExerciseIndex now points past the last exercise, the same
    // "no current exercise" state the other tracking types reach when their
    // final set completes — the session screen treats this as finished.
    expect(result.currentExerciseIndex).toBe(1);
    expect(result.exercises[result.currentExerciseIndex]).toBeUndefined();
  });
});
