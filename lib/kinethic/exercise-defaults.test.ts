import { describe, expect, it } from "vitest";
import { suggestTrackingType } from "./exercise-defaults";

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
});
