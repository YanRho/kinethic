import { Equipment, TrackingType } from "./domain";

export const trackingTypeOptions: {
  value: TrackingType;
  label: string;
  description: string;
}[] = [
  { value: "weight_reps", label: "Strength", description: "weight and reps" },
  { value: "reps", label: "Bodyweight", description: "reps only" },
  { value: "duration", label: "Timed", description: "duration" },
  { value: "other", label: "Other", description: "free-text log" },
];

const durationKeywords = ["plank", "hold", "wall sit", "dead hang", "carry"];

export function suggestTrackingType(
  name: string,
  equipment?: Equipment,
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
