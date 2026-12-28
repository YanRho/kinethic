import { afterEach, expect, it, vi } from "vitest";
import { parseProfileDetails } from "./domain";
import { builtInExercises } from "./exercise-catalog";
import { repository } from "./repository";
import { mockStorage } from "./test-support";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("keeps skipped details empty through profile edits", () => {
  mockStorage();
  const profile = repository.createProfile({ name: "Sam", accent: "blue" });
  expect(profile.activeSplitId).toBeNull();
  expect(repository.read().workouts).toEqual({});
  const partial = parseProfileDetails("", "", "150", "lb", "");
  if (typeof partial === "string") throw Error(partial);
  repository.updateProfile(profile.id, { name: "Sam", ...partial });
  const saved = repository.read().profiles[profile.id];
  expect(saved.weightLb).toBe(150);
  expect(saved.sex).toBeUndefined();
  expect(saved.birthDate).toBeUndefined();
  expect(saved.heightIn).toBeUndefined();
  expect(parseProfileDetails("", "", "", "lb", "60")).toMatchObject({
    heightIn: 60,
  });
  expect(typeof parseProfileDetails("", "", "", "lb", "5")).toBe("string");
});

it("starts a catalog workout on Sunday and repeats Tuesday and Thursday", () => {
  mockStorage();
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 27, 12));
  const profile = repository.createProfile({
    name: "Sam",
    accent: "blue",
    starter: true,
  });
  const data = repository.read();
  const schedule = data.splits[profile.activeSplitId!].schedule;
  const workout = data.workouts[schedule.sunday!];
  expect(schedule.tuesday).toBe(workout.id);
  expect(schedule.thursday).toBe(workout.id);
  expect(Object.values(schedule).filter(Boolean)).toHaveLength(3);
  expect(workout.exercises).toHaveLength(4);
  for (const exercise of workout.exercises)
    expect(builtInExercises[exercise.exerciseId]).toBeDefined();
  expect(repository.startWorkoutSession(profile.id, workout.id)).not.toBeNull();
});
