import { describe, expect, it } from "vitest";
import { suggestTrackingType, trackingTypeOptions } from "./exercise-defaults";

describe("suggestTrackingType", () => {
  it("defaults cable exercises to weight and reps", () => {
    expect(suggestTrackingType("Cable row", "Cable Machine")).toBe(
      "weight_reps",
    );
  });

  it("defaults bodyweight exercises to reps", () => {
    expect(suggestTrackingType("Push-up", "Bodyweight")).toBe("reps");
  });

  it("defaults planks to duration regardless of equipment", () => {
    expect(suggestTrackingType("Plank", "Bodyweight")).toBe("duration");
  });

  it("defaults holds to duration even on weighted equipment", () => {
    expect(suggestTrackingType("Farmer's carry", "Dumbbells")).toBe(
      "duration",
    );
  });

  it("is case-insensitive", () => {
    expect(suggestTrackingType("SIDE PLANK", "Bodyweight")).toBe("duration");
  });

  it("never auto-suggests the free-text 'other' type", () => {
    expect(suggestTrackingType("Anything at all", "Resistance Band")).not.toBe(
      "other",
    );
    expect(suggestTrackingType("Anything at all")).not.toBe("other");
  });

  it("falls back to weight and reps when equipment is skipped", () => {
    expect(suggestTrackingType("Cable Y Raise")).toBe("weight_reps");
  });
});

describe("trackingTypeOptions", () => {
  it("exposes exactly the four beginner-friendly tracking methods", () => {
    expect(trackingTypeOptions).toEqual([
      { value: "weight_reps", label: "Strength", description: "weight and reps" },
      { value: "reps", label: "Bodyweight", description: "reps only" },
      { value: "duration", label: "Timed", description: "duration" },
      { value: "other", label: "Other", description: "free-text log" },
    ]);
  });
});
