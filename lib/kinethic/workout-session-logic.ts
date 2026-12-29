import { WorkoutSession } from "./domain";

function updateCurrentExercise(
  session: WorkoutSession,
  updater: (
    exercise: WorkoutSession["exercises"][number],
  ) => WorkoutSession["exercises"][number],
): WorkoutSession {
  return {
    ...session,
    exercises: session.exercises.map((exercise, index) =>
      index === session.currentExerciseIndex ? updater(exercise) : exercise,
    ),
  };
}

/**
 * Saves a free-text "other" log entry. Used for both the initial log and
 * later edits: editing preserves the original completedAt instead of
 * re-stamping it, and the current exercise never auto-advances, so the
 * logged entry stays visible for review. A blank/whitespace-only note is
 * rejected (returns the session unchanged) so an edit can never clear a
 * previously saved log.
 */
export function logOtherExerciseEntry(
  session: WorkoutSession,
  note: string,
): WorkoutSession {
  const currentExercise = session.exercises[session.currentExerciseIndex];
  const trimmed = note.trim();
  if (
    !currentExercise ||
    currentExercise.trackingType !== "other" ||
    !trimmed
  ) {
    return session;
  }

  return {
    ...updateCurrentExercise(session, (exercise) => ({
      ...exercise,
      sets: exercise.sets.map((set) =>
        set.setNumber === 1
          ? {
              ...set,
              actualNote: trimmed,
              completedAt: set.completedAt ?? new Date().toISOString(),
            }
          : set,
      ),
    })),
    restEndsAt: null,
  };
}

/**
 * Marks the current exercise as skipped and advances past it. No-op if
 * there is no current exercise, or if it has already been completed —
 * completed and skipped are mutually exclusive, so a logged "other" entry
 * (which stays visible for review/editing instead of auto-advancing) can
 * never be skipped out from under its saved log.
 */
export function skipCurrentExercise(session: WorkoutSession): WorkoutSession {
  const currentExercise = session.exercises[session.currentExerciseIndex];
  const isComplete = currentExercise?.sets.every((set) => set.completedAt);

  if (!currentExercise || isComplete) {
    return session;
  }

  const skippedAt = new Date().toISOString();

  return {
    ...updateCurrentExercise(session, (exercise) => ({
      ...exercise,
      skippedAt,
    })),
    currentExerciseIndex: session.currentExerciseIndex + 1,
    restEndsAt: null,
  };
}

/**
 * Explicitly advances past a completed "other" exercise. No-op unless the
 * current exercise is a logged "other" entry, so it can't skip ahead of an
 * unsaved draft or affect the other tracking types (which auto-advance on
 * set completion instead).
 */
export function advanceCompletedOtherExercise(
  session: WorkoutSession,
): WorkoutSession {
  const currentExercise = session.exercises[session.currentExerciseIndex];
  const isLogged = currentExercise?.sets.every((set) => set.completedAt);

  if (
    !currentExercise ||
    currentExercise.trackingType !== "other" ||
    !isLogged
  ) {
    return session;
  }

  return {
    ...session,
    currentExerciseIndex: session.currentExerciseIndex + 1,
    restEndsAt: null,
  };
}
