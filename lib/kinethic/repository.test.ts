import { afterEach, expect, it, vi } from "vitest";
import { emptySchedule } from "./domain";
import { repository } from "./repository";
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
