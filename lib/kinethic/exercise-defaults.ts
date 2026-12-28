import { Equipment, TrackingType } from "./domain";

const durationKeywords = ["plank", "hold", "wall sit", "dead hang", "carry"];

export function suggestTrackingType(
  name: string,
  equipment: Equipment,
): TrackingType {
  const normalized = name.trim().toLocaleLowerCase();
  if (durationKeywords.some((keyword) => normalized.includes(keyword))) {
    return "duration";
  }
  if (equipment === "Bodyweight" || equipment === "Resistance Band") {
    return "reps";
  }
  return "weight_reps";
}
