import { afterEach, expect, it, vi } from "vitest";
import { emptySchedule } from "./domain";
import { newWorkoutExercise, repository } from "./repository";
import { mockStorage } from "./test-support";

afterEach(() => {
  vi.unstubAllGlobals();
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
  const exercise = repository.saveExercise(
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
  expect(reloaded.exercises["custom:leg-day-special"]).toEqual(
    seedData.exercises["custom:leg-day-special"],
  );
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
