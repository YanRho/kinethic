import { afterEach, expect, it, vi } from "vitest";
import { emptySchedule } from "./domain";
import { newWorkoutExercise, repository } from "./repository";
import { mockStorage } from "./test-support";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("rejects saving a split that belongs to another profile", () => {
  mockStorage();
  const owner = repository.createProfile({ name: "Owner", accent: "blue" });
  const attacker = repository.createProfile({
    name: "Attacker",
    accent: "red",
  });
  const split = repository.saveSplit({
    profileId: owner.id,
    name: "Owner's split",
    schedule: emptySchedule(),
  });
  if (!split) throw new Error("expected split to save");

  const result = repository.saveSplit({
    id: split.id,
    profileId: attacker.id,
    name: "Stolen name",
    schedule: emptySchedule(),
  });

  expect(result).toBeNull();
  const stored = repository.read().splits[split.id];
  expect(stored.profileId).toBe(owner.id);
  expect(stored.name).toBe("Owner's split");
});

it("rejects activating a split that belongs to another profile", () => {
  mockStorage();
  const owner = repository.createProfile({ name: "Owner", accent: "blue" });
  const attacker = repository.createProfile({
    name: "Attacker",
    accent: "red",
  });
  const split = repository.saveSplit({
    profileId: owner.id,
    name: "Owner's split",
    schedule: emptySchedule(),
  });
  if (!split) throw new Error("expected split to save");

  repository.setActiveSplit(attacker.id, split.id);

  expect(repository.read().profiles[attacker.id].activeSplitId).toBeNull();
});

it("strips schedule entries that reference another profile's workout", () => {
  mockStorage();
  const owner = repository.createProfile({ name: "Owner", accent: "blue" });
  const other = repository.createProfile({ name: "Other", accent: "red" });
  const otherWorkout = repository.saveWorkout({
    profileId: other.id,
    name: "Other's workout",
    exercises: [],
  });
  if (!otherWorkout) throw new Error("expected workout to save");

  const schedule = emptySchedule();
  schedule.monday = otherWorkout.id;
  const split = repository.saveSplit({
    profileId: owner.id,
    name: "Owner's split",
    schedule,
  });

  expect(split?.schedule.monday).toBeNull();
});

it("saves a custom exercise with no equipment or target area and keeps it unspecified across reloads", () => {
  mockStorage();
  const profile = repository.createProfile({ name: "Sam", accent: "blue" });
  const exercise = repository.saveExercise(
    profile.id,
    "Cable Y Raise",
    "weight_reps",
    undefined,
    [],
    undefined,
    "Raise the handles out and up in a Y shape.",
  );

  expect(exercise.primaryMuscleGroup).toBeUndefined();
  expect(exercise.equipment).toBeUndefined();
  expect(exercise.instructions).toBe(
    "Raise the handles out and up in a Y shape.",
  );

  // read() re-runs sanitize() on every call, so this also verifies that
  // reconstructing exercises from storage doesn't force defaults or drop
  // instructions for custom exercises.
  const reloaded = repository.read().exercises[exercise.id];
  expect(reloaded.primaryMuscleGroup).toBeUndefined();
  expect(reloaded.equipment).toBeUndefined();
  expect(reloaded.instructions).toBe(
    "Raise the handles out and up in a Y shape.",
  );
});

it("preserves pre-existing workout history data untouched after adding the 'other' tracking type", () => {
  const existingSession = {
    id: "session-1",
    profileId: "profile-1",
    workoutId: "workout-1",
    workoutName: "Leg Day",
    startedAt: "2026-01-01T00:00:00.000Z",
    pausedAt: null,
    accumulatedPausedSeconds: 0,
    completedAt: "2026-01-01T01:00:00.000Z",
    currentExerciseIndex: 1,
    restEndsAt: null,
    exercises: [
      {
        id: "session-exercise-1",
        templateExerciseId: "template-1",
        exerciseId: "custom:leg-day-special",
        exerciseName: "Special Leg Press",
        target: { kind: "exact", reps: 10 },
        restSeconds: 90,
        plannedWeight: 200,
        weightUnit: "lb",
        trackingType: "weight_reps",
        sets: [
          {
            setNumber: 1,
            actualWeight: 205,
            actualReps: 10,
            completedAt: "2026-01-01T00:10:00.000Z",
          },
        ],
      },
    ],
  };
  const seedData = {
    schemaVersion: 17,
    profiles: {
      "profile-1": {
        id: "profile-1",
        name: "Sam",
        accent: "blue",
        activeSplitId: null,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    },
    splits: {},
    workouts: {},
    exercises: {
      "custom:leg-day-special": {
        id: "custom:leg-day-special",
        name: "Special Leg Press",
        primaryMuscleGroup: "Quadriceps",
        secondaryMuscleGroups: ["Glutes"],
        equipment: "Machine",
        source: "custom",
        trackingType: "weight_reps",
      },
    },
    workoutSessions: { "session-1": existingSession },
    exercisePreferences: {},
  };

  mockStorage({ "kinethic:data": JSON.stringify(seedData) });

  const reloaded = repository.read();
  expect(reloaded.workoutSessions["session-1"]).toEqual(existingSession);
  // No workout references this exercise in this fixture, so ownership
  // migration (tested separately) falls back to the only profile present.
  expect(reloaded.exercises["custom:leg-day-special"]).toEqual({
    ...seedData.exercises["custom:leg-day-special"],
    profileId: "profile-1",
  });
});

it("defaults a single set for free-text 'other' exercises but keeps 3 sets for the existing types", () => {
  expect(newWorkoutExercise("exercise-1", "other").sets).toBe(1);
  expect(newWorkoutExercise("exercise-1", "weight_reps").sets).toBe(3);
  expect(newWorkoutExercise("exercise-1", "reps").sets).toBe(3);
  expect(newWorkoutExercise("exercise-1", "duration").sets).toBe(3);
});

it("preserves the 'other' tracking type for a workout exercise across reloads", () => {
  mockStorage();
  const profile = repository.createProfile({ name: "Sam", accent: "blue" });
  const workout = repository.saveWorkout({
    profileId: profile.id,
    name: "Mixed Workout",
    exercises: [
      newWorkoutExercise("builtin:leg-press", "weight_reps"),
      newWorkoutExercise("custom:evening-walk", "other"),
    ],
  });
  if (!workout) throw new Error("expected workout to save");

  const reloaded = repository.read().workouts[workout.id];
  expect(reloaded.exercises[0].trackingType).toBe("weight_reps");
  expect(reloaded.exercises[1].trackingType).toBe("other");
  expect(reloaded.exercises[1].sets).toBe(1);
});

it("keeps custom exercises private to the profile that created them", () => {
  mockStorage();
  const owner = repository.createProfile({ name: "Owner", accent: "blue" });
  const other = repository.createProfile({ name: "Other", accent: "red" });

  const exercise = repository.saveExercise(
    owner.id,
    "Cable Y Raise",
    "weight_reps",
    "Shoulders",
    [],
    "Cable Machine",
    "Personal shoulder rehab notes.",
  );

  const allExercises = Object.values(repository.read().exercises);
  expect(
    allExercises.filter((candidate) => candidate.id === exercise.id),
  ).toHaveLength(1);
  expect(exercise.profileId).toBe(owner.id);

  // The other profile creating an identically-named exercise must not
  // reuse or merge with the owner's private exercise.
  const otherExercise = repository.saveExercise(
    other.id,
    "Cable Y Raise",
    "weight_reps",
    "Shoulders",
    [],
    "Cable Machine",
  );
  expect(otherExercise.id).not.toBe(exercise.id);
  expect(otherExercise.instructions).toBeUndefined();
});

it("refuses to delete a custom exercise owned by a different profile", () => {
  mockStorage();
  const owner = repository.createProfile({ name: "Owner", accent: "blue" });
  const attacker = repository.createProfile({
    name: "Attacker",
    accent: "red",
  });
  const exercise = repository.saveExercise(owner.id, "Cable Y Raise");

  repository.deleteExercise(attacker.id, exercise.id);

  expect(repository.read().exercises[exercise.id]).toBeDefined();
});

it("removes a profile's custom exercises (and references to them) when the profile is deleted", () => {
  mockStorage();
  const owner = repository.createProfile({ name: "Owner", accent: "blue" });
  const exercise = repository.saveExercise(owner.id, "Cable Y Raise");
  repository.toggleFavoriteExercise(owner.id, exercise.id);
  const workout = repository.saveWorkout({
    profileId: owner.id,
    name: "Shoulder Day",
    exercises: [newWorkoutExercise(exercise.id, "weight_reps")],
  });
  if (!workout) throw new Error("expected workout to save");

  repository.deleteProfile(owner.id);

  const data = repository.read();
  expect(data.exercises[exercise.id]).toBeUndefined();
  expect(data.workouts[workout.id]).toBeUndefined();
  expect(data.exercisePreferences[owner.id]).toBeUndefined();
});

it("attributes a pre-existing ownerless custom exercise to the profile whose workout references it", () => {
  const seedData = {
    schemaVersion: 17,
    profiles: {
      "older-profile": {
        id: "older-profile",
        name: "Older",
        accent: "blue",
        activeSplitId: null,
        createdAt: "2025-01-01T00:00:00.000Z",
        updatedAt: "2025-01-01T00:00:00.000Z",
      },
      "newer-profile": {
        id: "newer-profile",
        name: "Newer",
        accent: "red",
        activeSplitId: null,
        createdAt: "2025-06-01T00:00:00.000Z",
        updatedAt: "2025-06-01T00:00:00.000Z",
      },
    },
    splits: {},
    workouts: {
      "workout-1": {
        id: "workout-1",
        profileId: "newer-profile",
        name: "Leg Day",
        exercises: [
          {
            id: "item-1",
            exerciseId: "custom:orphan",
            sets: 3,
            reps: { kind: "exact", reps: 10 },
            restSeconds: 60,
            trackingType: "weight_reps",
          },
        ],
        createdAt: "2025-06-02T00:00:00.000Z",
        updatedAt: "2025-06-02T00:00:00.000Z",
      },
    },
    exercises: {
      "custom:orphan": {
        id: "custom:orphan",
        name: "Orphaned Exercise",
        secondaryMuscleGroups: [],
        source: "custom",
        trackingType: "weight_reps",
      },
    },
    workoutSessions: {},
    exercisePreferences: {},
  };

  mockStorage({ "kinethic:data": JSON.stringify(seedData) });

  const reloaded = repository.read().exercises["custom:orphan"];
  expect(reloaded.profileId).toBe("newer-profile");
});

it("refuses to overwrite storage it could not parse, instead of silently treating it as empty", () => {
  const consoleError = vi
    .spyOn(console, "error")
    .mockImplementation(() => undefined);
  const storage = mockStorage({ "kinethic:data": "{not valid json" });

  // Reading corrupted data should not crash, but must not look "normal"
  // either: the raw bytes on disk must stay untouched.
  expect(repository.read().profiles).toEqual({});
  expect(storage.get("kinethic:data")).toBe("{not valid json");
  expect(consoleError).toHaveBeenCalled();

  expect(() =>
    repository.createProfile({ name: "Sam", accent: "blue" }),
  ).toThrow();
  expect(storage.get("kinethic:data")).toBe("{not valid json");
});

it("clears legacy profile storage after migrating it, so a deleted profile cannot be resurrected", () => {
  const storage = mockStorage({
    "kinethic:profiles": JSON.stringify([
      { id: "legacy-profile", name: "Legacy Sam", accent: "blue" },
    ]),
  });

  // First read triggers migration from the legacy key.
  const migrated = repository.read().profiles["legacy-profile"];
  expect(migrated).toBeDefined();
  expect(storage.has("kinethic:profiles")).toBe(false);

  // Simulate the user deleting the profile, then something clearing the
  // current storage key (e.g. the browser's "clear site data").
  repository.deleteProfile("legacy-profile");
  storage.delete("kinethic:data");

  // The legacy key is already gone, so the deleted profile must not
  // reappear on the next read.
  expect(repository.read().profiles["legacy-profile"]).toBeUndefined();
});

function startOtherExerciseSession() {
  const profile = repository.createProfile({ name: "Sam", accent: "blue" });
  const exercise = repository.saveExercise(
    profile.id,
    "Evening Walk",
    "other",
  );
  const workout = repository.saveWorkout({
    profileId: profile.id,
    name: "Mixed Workout",
    exercises: [newWorkoutExercise(exercise.id, "other")],
  });
  if (!workout) throw new Error("expected workout to save");

  const started = repository.startWorkoutSession(profile.id, workout.id);
  if (!started) throw new Error("expected session to start");
  return started;
}

it("rejects a stale skip from one tab after another tab already logged the 'other' exercise, preserving the saved log", () => {
  mockStorage();
  const started = startOtherExerciseSession();
  // Both browser tabs loaded the session at the same version.
  const tabA = structuredClone(started);
  const tabB = structuredClone(started);

  const loggedByTabB = {
    ...tabB,
    exercises: tabB.exercises.map((exercise) => ({
      ...exercise,
      sets: exercise.sets.map((set) => ({
        ...set,
        actualNote: "Walked 2 miles",
        completedAt: "2026-01-01T00:10:00.000Z",
      })),
    })),
  };
  const completeResult = repository.saveWorkoutSession(loggedByTabB);
  expect(completeResult.status).toBe("saved");

  // Tab A is still on the old version and didn't see tab B's log; its skip
  // confirmation was opened against the stale, unlogged state.
  const skippedByTabA = {
    ...tabA,
    exercises: tabA.exercises.map((exercise) => ({
      ...exercise,
      skippedAt: "2026-01-01T00:11:00.000Z",
    })),
    currentExerciseIndex: 1,
  };
  const skipResult = repository.saveWorkoutSession(skippedByTabA);

  expect(skipResult.status).toBe("conflict");
  expect(skipResult.session?.exercises[0].skippedAt).toBeUndefined();
  expect(skipResult.session?.exercises[0].sets[0].actualNote).toBe(
    "Walked 2 miles",
  );
  expect(skipResult.session?.exercises[0].sets[0].completedAt).toBe(
    "2026-01-01T00:10:00.000Z",
  );

  const stored = repository.read().workoutSessions[started.id];
  expect(stored.exercises[0].skippedAt).toBeUndefined();
  expect(stored.exercises[0].sets[0].actualNote).toBe("Walked 2 miles");
});

it("rejects a stale log from one tab after another tab already skipped the 'other' exercise", () => {
  mockStorage();
  const started = startOtherExerciseSession();
  const tabA = structuredClone(started);
  const tabB = structuredClone(started);

  const skippedByTabA = {
    ...tabA,
    exercises: tabA.exercises.map((exercise) => ({
      ...exercise,
      skippedAt: "2026-01-01T00:11:00.000Z",
    })),
    currentExerciseIndex: 1,
  };
  const skipResult = repository.saveWorkoutSession(skippedByTabA);
  expect(skipResult.status).toBe("saved");

  // Tab B is still on the old version and attempts to log the exercise
  // tab A already skipped.
  const loggedByTabB = {
    ...tabB,
    exercises: tabB.exercises.map((exercise) => ({
      ...exercise,
      sets: exercise.sets.map((set) => ({
        ...set,
        actualNote: "Walked 2 miles",
        completedAt: "2026-01-01T00:10:00.000Z",
      })),
    })),
  };
  const completeResult = repository.saveWorkoutSession(loggedByTabB);

  expect(completeResult.status).toBe("conflict");
  expect(completeResult.session?.exercises[0].skippedAt).toBe(
    "2026-01-01T00:11:00.000Z",
  );
  expect(completeResult.session?.exercises[0].sets[0].completedAt).toBeUndefined();

  const stored = repository.read().workoutSessions[started.id];
  expect(stored.exercises[0].skippedAt).toBe("2026-01-01T00:11:00.000Z");
  expect(stored.exercises[0].sets[0].completedAt).toBeUndefined();
});

it("rejects any stale save once a newer version has been persisted, without losing the newer tab's edit", () => {
  mockStorage();
  const profile = repository.createProfile({ name: "Sam", accent: "blue" });
  const exerciseA = repository.saveExercise(profile.id, "Leg Press");
  const exerciseB = repository.saveExercise(profile.id, "Bench Press");
  const workout = repository.saveWorkout({
    profileId: profile.id,
    name: "Full Body",
    exercises: [
      newWorkoutExercise(exerciseA.id, "weight_reps"),
      newWorkoutExercise(exerciseB.id, "weight_reps"),
    ],
  });
  if (!workout) throw new Error("expected workout to save");
  const started = repository.startWorkoutSession(profile.id, workout.id);
  if (!started) throw new Error("expected session to start");

  const tabA = structuredClone(started);
  const tabB = structuredClone(started);

  const editedByTabA = {
    ...tabA,
    exercises: tabA.exercises.map((exercise, index) =>
      index === 0
        ? {
            ...exercise,
            notes: "Felt strong today",
          }
        : exercise,
    ),
  };
  expect(repository.saveWorkoutSession(editedByTabA).status).toBe("saved");

  // Tab B is still on the pre-edit version and tries to save its own,
  // unrelated edit to the other exercise.
  const editedByTabB = {
    ...tabB,
    exercises: tabB.exercises.map((exercise, index) =>
      index === 1
        ? {
            ...exercise,
            notes: "Should have used less weight",
          }
        : exercise,
    ),
  };
  const result = repository.saveWorkoutSession(editedByTabB);

  expect(result.status).toBe("conflict");
  // Tab A's edit must survive, and tab B's stale edit must not overwrite it.
  expect(result.session?.exercises[0].notes).toBe("Felt strong today");
  expect(result.session?.exercises[1].notes).toBeUndefined();
});

it("normalizes legacy records where an 'other' exercise was saved as both completed and skipped, keeping the log and clearing the stray skip", () => {
  const seedData = {
    schemaVersion: 17,
    profiles: {
      "profile-1": {
        id: "profile-1",
        name: "Sam",
        accent: "blue",
        activeSplitId: null,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    },
    splits: {},
    workouts: {},
    exercises: {
      "custom:evening-walk": {
        id: "custom:evening-walk",
        name: "Evening Walk",
        secondaryMuscleGroups: [],
        source: "custom",
        trackingType: "other",
        profileId: "profile-1",
      },
    },
    workoutSessions: {
      "session-1": {
        id: "session-1",
        profileId: "profile-1",
        workoutId: "workout-1",
        workoutName: "Evening Routine",
        startedAt: "2026-01-01T00:00:00.000Z",
        completedAt: "2026-01-01T01:00:00.000Z",
        currentExerciseIndex: 1,
        restEndsAt: null,
        exercises: [
          {
            id: "session-exercise-1",
            templateExerciseId: "template-1",
            exerciseId: "custom:evening-walk",
            exerciseName: "Evening Walk",
            target: { kind: "exact", reps: 0 },
            restSeconds: 0,
            weightUnit: "lb",
            trackingType: "other",
            skippedAt: "2026-01-01T00:11:00.000Z",
            sets: [
              {
                setNumber: 1,
                actualNote: "Walked 2 miles",
                completedAt: "2026-01-01T00:10:00.000Z",
              },
            ],
          },
        ],
      },
    },
    exercisePreferences: {},
  };

  mockStorage({ "kinethic:data": JSON.stringify(seedData) });

  const reloaded = repository.read().workoutSessions["session-1"];
  expect(reloaded.exercises[0].skippedAt).toBeUndefined();
  // The saved log and its completion timestamp must survive untouched.
  expect(reloaded.exercises[0].sets[0].actualNote).toBe("Walked 2 miles");
  expect(reloaded.exercises[0].sets[0].completedAt).toBe(
    "2026-01-01T00:10:00.000Z",
  );
  // The historical session itself is not deleted.
  expect(reloaded.id).toBe("session-1");
});

it("leaves a skipped 'other' exercise with no valid log untouched (nothing to prioritize)", () => {
  const seedData = {
    schemaVersion: 17,
    profiles: {
      "profile-1": {
        id: "profile-1",
        name: "Sam",
        accent: "blue",
        activeSplitId: null,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    },
    splits: {},
    workouts: {},
    exercises: {
      "custom:evening-walk": {
        id: "custom:evening-walk",
        name: "Evening Walk",
        secondaryMuscleGroups: [],
        source: "custom",
        trackingType: "other",
        profileId: "profile-1",
      },
    },
    workoutSessions: {
      "session-1": {
        id: "session-1",
        profileId: "profile-1",
        workoutId: "workout-1",
        workoutName: "Evening Routine",
        startedAt: "2026-01-01T00:00:00.000Z",
        completedAt: "2026-01-01T01:00:00.000Z",
        currentExerciseIndex: 1,
        restEndsAt: null,
        exercises: [
          {
            id: "session-exercise-1",
            templateExerciseId: "template-1",
            exerciseId: "custom:evening-walk",
            exerciseName: "Evening Walk",
            target: { kind: "exact", reps: 0 },
            restSeconds: 0,
            weightUnit: "lb",
            trackingType: "other",
            skippedAt: "2026-01-01T00:11:00.000Z",
            sets: [{ setNumber: 1 }],
          },
        ],
      },
    },
    exercisePreferences: {},
  };

  mockStorage({ "kinethic:data": JSON.stringify(seedData) });

  const reloaded = repository.read().workoutSessions["session-1"];
  expect(reloaded.exercises[0].skippedAt).toBe("2026-01-01T00:11:00.000Z");
  expect(reloaded.exercises[0].sets[0].completedAt).toBeUndefined();
});
