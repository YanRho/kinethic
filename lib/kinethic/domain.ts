export const weekdays = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
] as const;

export type DayKey = (typeof weekdays)[number];
export type Id = string;
export type TrackingType = "weight_reps" | "reps" | "duration" | "other";
export type Sex = "female" | "male";
export type WeightUnit = "lb" | "kg";
export type HeightUnit = "ftin" | "cm";

const LB_PER_KG = 2.2046226218;
const CM_PER_IN = 2.54;
export const lbToKg = (lb: number) => lb / LB_PER_KG;
export const kgToLb = (kg: number) => kg * LB_PER_KG;
export const inToCm = (inches: number) => inches * CM_PER_IN;
export const cmToIn = (cm: number) => cm / CM_PER_IN;
export const roundTo1 = (value: number) => Math.round(value * 10) / 10;

export const muscleGroupOptions = [
  "Chest",
  "Back",
  "Shoulders",
  "Biceps",
  "Triceps",
  "Quadriceps",
  "Hamstrings",
  "Glutes",
  "Calves",
  "Core",
] as const;

export type MuscleGroup = (typeof muscleGroupOptions)[number];

export const equipmentOptions = [
  "Machine",
  "Cable Machine",
  "Smith Machine",
  "Dumbbells",
  "Bodyweight",
  "Resistance Band",
] as const;

export type Equipment = (typeof equipmentOptions)[number];

export const getExerciseKey = (name: string, equipment?: Equipment): string =>
  `${name.trim().toLocaleLowerCase()}::${(equipment ?? "unspecified").toLocaleLowerCase()}`;

export const cleanName = (name: string) => name.trim().replace(/\s+/g, " ");
export const nameKey = (name: string) => cleanName(name).toLocaleLowerCase();

export type Profile = {
  id: Id;
  name: string;
  accent: string;
  birthDate?: string;
  sex?: Sex;
  weightLb?: number;
  weightUnit?: WeightUnit;
  heightIn?: number;
  heightUnit?: HeightUnit;
  activeSplitId: Id | null;
  createdAt: string;
  updatedAt: string;
};

export type WeeklySchedule = Record<DayKey, Id | null>;

export type WorkoutSplit = {
  id: Id;
  profileId: Id;
  name: string;
  schedule: WeeklySchedule;
  createdAt: string;
  updatedAt: string;
};

export type RepTarget =
  | { kind: "exact"; reps: number }
  | { kind: "range"; min: number; max: number };

export type WorkoutExercise = {
  id: Id;
  exerciseId: Id;
  sets: number;
  reps: RepTarget;
  restSeconds: number;
  weight?: number;
  weightUnit?: "lb" | "kg";
  notes?: string;
  trackingType?: TrackingType;
  durationSeconds?: number;
};

export type Workout = {
  id: Id;
  profileId: Id;
  name: string;
  exercises: WorkoutExercise[];
  createdAt: string;
  updatedAt: string;
};

export type ExerciseDefinition = {
  id: Id;
  name: string;
  aliases?: string[];
  primaryMuscleGroup?: MuscleGroup;
  secondaryMuscleGroups: MuscleGroup[];
  equipment?: Equipment;
  source: "builtin" | "custom";
  trackingType: TrackingType;
  instructions?: string;
  /** Owning profile for custom exercises. Absent for shared built-ins. */
  profileId?: Id;
};

export type SessionSet = {
  setNumber: number;
  actualWeight?: number;
  actualReps?: number;
  completedAt?: string;
  actualDurationSeconds?: number;
  actualNote?: string;
};

export type SessionExercise = {
  id: Id;
  templateExerciseId: Id;
  exerciseId: Id;
  exerciseName: string;
  target: RepTarget;
  restSeconds: number;
  plannedWeight?: number;
  weightUnit: "lb" | "kg";
  notes?: string;
  sets: SessionSet[];
  skippedAt?: string;
  trackingType: TrackingType;
  targetDurationSeconds?: number;
};

export type WorkoutSession = {
  id: Id;
  profileId: Id;
  workoutId: Id;
  workoutName: string;
  startedAt: string;
  pausedAt?: string | null;
  accumulatedPausedSeconds?: number;
  completedAt: string | null;
  currentExerciseIndex: number;
  restEndsAt: string | null;
  exercises: SessionExercise[];
  /**
   * Optimistic-concurrency counter. Bumped on every persisted write so a
   * stale browser tab's save (built from an old in-memory snapshot) can be
   * detected and rejected instead of silently overwriting newer progress.
   * Absent on sessions saved before this existed; treated as 0.
   */
  version?: number;
};

export type ExercisePreferences = {
  favoriteExerciseIds: Id[];
  recentExerciseIds: Id[];
};

export type KinEthicData = {
  schemaVersion: 17;
  profiles: Record<Id, Profile>;
  splits: Record<Id, WorkoutSplit>;
  workouts: Record<Id, Workout>;
  exercises: Record<Id, ExerciseDefinition>;
  workoutSessions: Record<Id, WorkoutSession>;
  exercisePreferences: Record<Id, ExercisePreferences>;
};

export const emptySchedule = (): WeeklySchedule => ({
  monday: null,
  tuesday: null,
  wednesday: null,
  thursday: null,
  friday: null,
  saturday: null,
  sunday: null,
});

export const emptyData = (): KinEthicData => ({
  schemaVersion: 17,
  profiles: {},
  splits: {},
  workouts: {},
  exercises: {},
  workoutSessions: {},
  exercisePreferences: {},
});

export const dayLabel = (day: DayKey) => day[0].toUpperCase() + day.slice(1);

export function localDay(date = new Date()): DayKey {
  const index = date.getDay() === 0 ? 6 : date.getDay() - 1;
  return weekdays[index];
}

export function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export function ageFromBirthDate(birthDate: string, today = new Date()) {
  const [year, month, day] = birthDate.split("-").map(Number);
  if (!year || !month || !day) return null;

  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  let age = today.getFullYear() - year;
  if (
    today.getMonth() < month - 1 ||
    (today.getMonth() === month - 1 && today.getDate() < day)
  ) {
    age -= 1;
  }
  return age;
}

export function parseProfileDetails(
  birthDate: string,
  sex: Sex | "",
  weight: string,
  weightUnit: WeightUnit,
  heightIn: string,
) {
  const age = ageFromBirthDate(birthDate);
  if (birthDate && (age === null || age < 13 || age > 120))
    return "Enter a valid birthdate for age 13–120 or leave it blank.";
  const weightInput = Number(weight);
  const weightLb = weightUnit === "kg" ? kgToLb(weightInput) : weightInput;
  if (weight && !(weightLb >= 33 && weightLb <= 1400))
    return "Enter a weight between 33–1,400 lb (15–635 kg) or leave it blank.";
  const height = Number(heightIn);
  if (heightIn && !(height >= 12 && height <= 96))
    return "Enter a height between 1–8 ft (30–244 cm) or leave it blank.";
  return {
    birthDate: birthDate || undefined,
    sex: sex || undefined,
    weightLb: weight ? roundTo1(weightLb) : undefined,
    heightIn: heightIn ? roundTo1(height) : undefined,
  };
}
