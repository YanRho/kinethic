import {
  DayKey,
  Equipment,
  ExerciseDefinition,
  localDay,
  Id,
  KinEthicData,
  MuscleGroup,
  Profile,
  RepTarget,
  TrackingType,
  Workout,
  WorkoutExercise,
  WorkoutSession,
  WorkoutSplit,
  emptyData,
  emptySchedule,
  equipmentOptions,
  getExerciseKey,
  cleanName,
  nameKey,
  muscleGroupOptions,
  weekdays,
} from "./domain";
import { builtInExercises } from "./exercise-catalog";
import { getPersonalRecordWeight } from "./workout-history";

type ProfileDetails = Pick<
  Profile,
  | "name"
  | "birthDate"
  | "sex"
  | "weightLb"
  | "weightUnit"
  | "heightIn"
  | "heightUnit"
>;
type NewProfile = ProfileDetails & { accent: string; starter?: boolean };

export type SaveWorkoutSessionResult =
  | { status: "saved"; session: WorkoutSession }
  | { status: "conflict"; session: WorkoutSession }
  | { status: "unavailable"; session: null };

export interface KinEthicRepository {
  getSnapshot(): string;
  getServerSnapshot(): string;
  subscribe(listener: () => void): () => void;
  read(): KinEthicData;
  createProfile(input: NewProfile): Profile;
  updateProfile(profileId: Id, input: ProfileDetails): Profile | null;
  deleteProfile(profileId: Id): void;
  saveSplit(input: {
    id?: Id;
    profileId: Id;
    name: string;
    schedule: Record<DayKey, Id | null>;
  }): WorkoutSplit | null;
  setActiveSplit(profileId: Id, splitId: Id | null): void;
  deleteSplit(splitId: Id): void;
  saveWorkout(input: {
    id?: Id;
    profileId: Id;
    name: string;
    exercises: WorkoutExercise[];
  }): Workout | null;
  deleteWorkout(workoutId: Id): void;
  saveExercise(
    profileId: Id,
    name: string,
    trackingType?: TrackingType,
    primaryMuscleGroup?: MuscleGroup,
    secondaryMuscleGroups?: MuscleGroup[],
    equipment?: Equipment,
    instructions?: string,
  ): ExerciseDefinition;
  deleteExercise(profileId: Id, exerciseId: Id): void;
  toggleFavoriteExercise(profileId: Id, exerciseId: Id): void;
  recordRecentExercises(profileId: Id, exerciseIds: Id[]): void;
  startWorkoutSession(profileId: Id, workoutId: Id): WorkoutSession | null;
  pauseWorkoutSession(sessionId: Id): WorkoutSession | null;
  resumeWorkoutSession(sessionId: Id): WorkoutSession | null;
  saveWorkoutSession(session: WorkoutSession): SaveWorkoutSessionResult;
  discardWorkoutSession(sessionId: Id): boolean;
  deleteWorkoutHistoryEntry(sessionId: Id): boolean;
  finishWorkoutSession(sessionId: Id): WorkoutSession | null;
}

const STORAGE_KEY = "kinethic:data";
const LEGACY_KEY = "kinethic:profiles";
const CHANGE_EVENT = "kinethic:data-changed";
const SERVER_SNAPSHOT = JSON.stringify(emptyData());

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const normalizeTrackingType = (value: unknown): TrackingType =>
  value === "reps"
    ? "reps"
    : value === "duration" || value === "cardio"
      ? "duration"
      : value === "other"
        ? "other"
        : "weight_reps";
const id = () => crypto.randomUUID();
const now = () => new Date().toISOString();

function migrateLegacy(raw: string | null): KinEthicData {
  const data = emptyData();
  if (!raw) {
    return data;
  }
  try {
    const profiles: unknown = JSON.parse(raw);
    if (!Array.isArray(profiles)) {
      return data;
    }
    for (const candidate of profiles) {
      if (
        !isRecord(candidate) ||
        typeof candidate.id !== "string" ||
        typeof candidate.name !== "string"
      )
        continue;
      const profileId = candidate.id;
      const stamp = now();
      const splitId = id();
      const schedule = emptySchedule();
      const legacySchedule = isRecord(candidate.schedule)
        ? candidate.schedule
        : {};
      for (const day of weekdays) {
        const entry = legacySchedule[day];
        if (!isRecord(entry) || entry.type === "rest") {
          continue;
        }
        const workoutId = id();
        data.workouts[workoutId] = {
          id: workoutId,
          profileId,
          name:
            typeof entry.title === "string" && entry.title.trim()
              ? entry.title.trim()
              : `${day[0].toUpperCase()}${day.slice(1)} Workout`,
          exercises: [],
          createdAt: stamp,
          updatedAt: stamp,
        };
        schedule[day] = workoutId;
      }
      data.splits[splitId] = {
        id: splitId,
        profileId,
        name: "My Split",
        schedule,
        createdAt: stamp,
        updatedAt: stamp,
      };
      data.profiles[profileId] = {
        id: profileId,
        name: candidate.name,
        accent:
          typeof candidate.accent === "string"
            ? candidate.accent
            : "from-cyan-300 via-blue-400 to-indigo-500",
        activeSplitId: splitId,
        createdAt: stamp,
        updatedAt: stamp,
      };
    }
  } catch {
    return data;
  }
  return data;
}

function sanitize(value: unknown): KinEthicData {
  if (
    !isRecord(value) ||
    ![1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17].includes(
      Number(value.schemaVersion),
    )
  ) {
    return emptyData();
  }
  const data = emptyData();
  for (const key of [
    "profiles",
    "splits",
    "workouts",
    "exercises",
    "workoutSessions",
    "exercisePreferences",
  ] as const) {
    if (isRecord(value[key])) {
      data[key] = value[key] as never;
    }
  }

  for (const workout of Object.values(data.workouts)) {
    for (const exercise of workout.exercises) {
      exercise.trackingType = normalizeTrackingType(exercise.trackingType);
    }
  }
  for (const profile of Object.values(data.profiles)) {
    const legacy = profile as Profile & { age?: number; gender?: string };
    if (
      !profile.birthDate &&
      Number.isInteger(legacy.age) &&
      legacy.age! >= 0
    ) {
      profile.birthDate = `${new Date().getFullYear() - legacy.age!}-01-01`;
    }
    delete legacy.age;
    if (!profile.sex) {
      profile.sex =
        legacy.gender === "woman" || legacy.gender === "female"
          ? "female"
          : legacy.gender === "man" || legacy.gender === "male"
            ? "male"
            : undefined;
    }
    delete legacy.gender;
  }
  for (const session of Object.values(data.workoutSessions)) {
    for (const exercise of session.exercises) {
      exercise.trackingType = normalizeTrackingType(exercise.trackingType);
      // Pre-existing records (saved before skipping a completed "other"
      // exercise was blocked) may have both skippedAt and a valid logged
      // entry. Completed and skipped are mutually exclusive, and a saved
      // free-text log always wins: clear the stray skippedAt without
      // touching the log itself.
      if (exercise.trackingType === "other" && exercise.skippedAt) {
        const hasValidLog = exercise.sets.some(
          (set) => set.completedAt && set.actualNote?.trim(),
        );
        if (hasValidLog) {
          delete exercise.skippedAt;
        }
      }
    }
  }

  data.exercises = Object.fromEntries(
    Object.entries(data.exercises).map(([exerciseId, exercise]) => {
      const legacy = exercise as ExerciseDefinition & {
        isCustom?: boolean;
        muscleGroup?: string;
        muscleGroups?: string[];
        primaryMuscleGroup?: string;
        secondaryMuscleGroups?: string[];
        equipment?: string[] | string;
      };
      const rawMuscleGroups = legacy.primaryMuscleGroup
        ? [legacy.primaryMuscleGroup, ...(legacy.secondaryMuscleGroups ?? [])]
        : (legacy.muscleGroups ??
          (legacy.muscleGroup ? [legacy.muscleGroup] : []));
      const rawEquipment = Array.isArray(legacy.equipment)
        ? legacy.equipment[0]
        : legacy.equipment;
      const equipmentAliases: Record<string, Equipment> = {
        Cable: "Cable Machine",
        Dumbbell: "Dumbbells",
        "Pulldown Machine": "Machine",
        Barbell: "Dumbbells",
        Kettlebell: "Dumbbells",
        Other: "Bodyweight",
      };
      const muscleAliases: Record<string, MuscleGroup> = {
        "Full Body": "Core",
        "Hip Abductors": "Glutes",
        Cardio: "Core",
        Other: "Core",
      };
      const muscleGroups = [
        ...new Set(
          rawMuscleGroups.map((muscleGroup) =>
            muscleGroupOptions.includes(muscleGroup as MuscleGroup)
              ? (muscleGroup as MuscleGroup)
              : (muscleAliases[muscleGroup] ?? "Core"),
          ),
        ),
      ];
      const equipment = rawEquipment
        ? equipmentOptions.includes(rawEquipment as Equipment)
          ? (rawEquipment as Equipment)
          : (equipmentAliases[rawEquipment] ?? "Bodyweight")
        : undefined;

      return [
        exerciseId,
        {
          id: legacy.id,
          name: legacy.name,
          aliases: legacy.aliases,
          primaryMuscleGroup: muscleGroups[0],
          secondaryMuscleGroups: muscleGroups.slice(1),
          equipment,
          source:
            legacy.source === "custom" || legacy.source === "builtin"
              ? legacy.source
              : legacy.isCustom
                ? "custom"
                : "builtin",
          trackingType: normalizeTrackingType(legacy.trackingType),
          instructions: legacy.instructions,
          profileId: legacy.profileId,
        } satisfies ExerciseDefinition,
      ];
    }),
  );

  // Custom exercises created before per-profile ownership existed have no
  // profileId. Attribute each to whichever profile's workouts reference it
  // (earliest-created if more than one does), falling back to the
  // earliest-created profile overall, so they don't silently vanish from
  // every profile's exercise library.
  const orphanedCustomExercises = Object.values(data.exercises).filter(
    (exercise) => exercise.source === "custom" && !exercise.profileId,
  );
  if (orphanedCustomExercises.length > 0) {
    const profilesByAge = Object.values(data.profiles).sort((a, b) =>
      a.createdAt.localeCompare(b.createdAt),
    );
    for (const exercise of orphanedCustomExercises) {
      const referencingProfileIds = new Set(
        Object.values(data.workouts)
          .filter((workout) =>
            workout.exercises.some((item) => item.exerciseId === exercise.id),
          )
          .map((workout) => workout.profileId),
      );
      const owner =
        profilesByAge.find((profile) => referencingProfileIds.has(profile.id)) ??
        profilesByAge[0];
      if (owner) {
        exercise.profileId = owner.id;
      }
    }
  }

  const builtInIds = new Set(Object.keys(builtInExercises));
  const removedBuiltInIds = new Set(
    Object.values(data.exercises)
      .filter(
        (exercise) =>
          exercise.source === "builtin" && !builtInIds.has(exercise.id),
      )
      .map((exercise) => exercise.id),
  );

  if (removedBuiltInIds.size > 0) {
    for (const workout of Object.values(data.workouts)) {
      workout.exercises = workout.exercises.filter(
        (item) => !removedBuiltInIds.has(item.exerciseId),
      );
    }
    for (const preferences of Object.values(data.exercisePreferences)) {
      preferences.favoriteExerciseIds = preferences.favoriteExerciseIds.filter(
        (exerciseId) => !removedBuiltInIds.has(exerciseId),
      );
      preferences.recentExerciseIds = preferences.recentExerciseIds.filter(
        (exerciseId) => !removedBuiltInIds.has(exerciseId),
      );
    }
  }

  data.exercises = Object.fromEntries(
    Object.entries(data.exercises).filter(
      ([exerciseId]) => !removedBuiltInIds.has(exerciseId),
    ),
  );
  data.exercises = {
    ...data.exercises,
    ...builtInExercises,
  };

  return data;
}

class LocalStorageRepository implements KinEthicRepository {
  private corrupted = false;
  private ensure(): string {
    if (typeof window === "undefined") {
      return SERVER_SNAPSHOT;
    }
    let raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      raw = JSON.stringify(migrateLegacy(localStorage.getItem(LEGACY_KEY)));
      localStorage.setItem(STORAGE_KEY, raw);
      // Once migrated, drop the legacy copy so it can never resurrect
      // deleted profiles if the current storage key is later cleared.
      localStorage.removeItem(LEGACY_KEY);
    }
    try {
      const sanitized = JSON.stringify(sanitize(JSON.parse(raw)));
      if (sanitized !== raw) {
        localStorage.setItem(STORAGE_KEY, sanitized);
      }
      this.corrupted = false;
      return sanitized;
    } catch (error) {
      this.corrupted = true;
      console.error(
        "KinEthic: stored data could not be read. Refusing to overwrite it until this is resolved.",
        error,
      );
      return SERVER_SNAPSHOT;
    }
  }
  getSnapshot = () => this.ensure();
  getServerSnapshot = () => SERVER_SNAPSHOT;
  read = () => JSON.parse(this.ensure()) as KinEthicData;
  subscribe = (listener: () => void) => {
    if (typeof window === "undefined") {
      return () => undefined;
    }
    const storage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) {
        listener();
      }
    };
    window.addEventListener("storage", storage);
    window.addEventListener(CHANGE_EVENT, listener);
    return () => {
      window.removeEventListener("storage", storage);
      window.removeEventListener(CHANGE_EVENT, listener);
    };
  };
  private write(data: KinEthicData) {
    if (this.corrupted) {
      throw new Error(
        "KinEthic: local data could not be read on this device. Refusing to save, since that data may still be recoverable.",
      );
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }
  createProfile(input: NewProfile) {
    const data = this.read();
    const stamp = now();
    const profileId = id();
    const profile: Profile = {
      id: profileId,
      name: input.name.trim(),
      accent: input.accent,
      birthDate: input.birthDate,
      sex: input.sex,
      weightLb: input.weightLb,
      weightUnit: input.weightUnit,
      heightIn: input.heightIn,
      heightUnit: input.heightUnit,
      activeSplitId: null,
      createdAt: stamp,
      updatedAt: stamp,
    };
    if (input.starter) {
      const workoutId = id();
      const splitId = id();
      const timestamps = { profileId, createdAt: stamp, updatedAt: stamp };
      data.workouts[workoutId] = {
        ...timestamps,
        id: workoutId,
        name: "Full body",
        exercises: [
          "leg-press",
          "machine-chest-press",
          "seated-cable-row",
          "leg-extension",
        ].map((slug) => newWorkoutExercise("builtin:" + slug, "weight_reps")),
      };
      const schedule = emptySchedule();
      const start = weekdays.indexOf(localDay());
      for (const offset of [0, 2, 4]) {
        schedule[weekdays[(start + offset) % 7]] = workoutId;
      }
      data.splits[splitId] = {
        ...timestamps,
        id: splitId,
        name: "Full body starter",
        schedule,
      };
      profile.activeSplitId = splitId;
    }
    data.profiles[profileId] = profile;
    this.write(data);
    return profile;
  }
  updateProfile(profileId: Id, input: ProfileDetails) {
    const data = this.read();
    const profile = data.profiles[profileId];
    if (!profile) return null;

    const updated: Profile = {
      ...profile,
      name: input.name.trim(),
      birthDate: input.birthDate,
      sex: input.sex,
      weightLb: input.weightLb,
      weightUnit: input.weightUnit,
      heightIn: input.heightIn,
      heightUnit: input.heightUnit,
      updatedAt: now(),
    };
    data.profiles[profileId] = updated;
    this.write(data);
    return updated;
  }
  deleteProfile(profileId: Id) {
    const data = this.read();
    delete data.profiles[profileId];
    Object.values(data.splits)
      .filter((x) => x.profileId === profileId)
      .forEach((x) => delete data.splits[x.id]);
    Object.values(data.workouts)
      .filter((x) => x.profileId === profileId)
      .forEach((x) => delete data.workouts[x.id]);
    Object.values(data.workoutSessions)
      .filter((session) => session.profileId === profileId)
      .forEach((session) => delete data.workoutSessions[session.id]);
    delete data.exercisePreferences[profileId];

    const removedExerciseIds = Object.values(data.exercises)
      .filter(
        (exercise) =>
          exercise.source === "custom" && exercise.profileId === profileId,
      )
      .map((exercise) => exercise.id);
    for (const exerciseId of removedExerciseIds) {
      delete data.exercises[exerciseId];
    }
    if (removedExerciseIds.length > 0) {
      for (const workout of Object.values(data.workouts)) {
        workout.exercises = workout.exercises.filter(
          (item) => !removedExerciseIds.includes(item.exerciseId),
        );
      }
      for (const preferences of Object.values(data.exercisePreferences)) {
        preferences.favoriteExerciseIds =
          preferences.favoriteExerciseIds.filter(
            (id) => !removedExerciseIds.includes(id),
          );
        preferences.recentExerciseIds = preferences.recentExerciseIds.filter(
          (id) => !removedExerciseIds.includes(id),
        );
      }
    }

    this.write(data);
  }
  saveSplit(input: {
    id?: Id;
    profileId: Id;
    name: string;
    schedule: Record<DayKey, Id | null>;
  }) {
    const data = this.read();
    const existing = input.id ? data.splits[input.id] : undefined;
    if (existing && existing.profileId !== input.profileId) {
      return null;
    }
    const schedule = { ...input.schedule };
    for (const day of weekdays) {
      const workoutId = schedule[day];
      if (workoutId && data.workouts[workoutId]?.profileId !== input.profileId) {
        schedule[day] = null;
      }
    }
    const stamp = now();
    const split: WorkoutSplit = {
      id: existing?.id ?? id(),
      profileId: input.profileId,
      name: input.name.trim(),
      schedule,
      createdAt: existing?.createdAt ?? stamp,
      updatedAt: stamp,
    };
    data.splits[split.id] = split;
    this.write(data);
    return split;
  }
  setActiveSplit(profileId: Id, splitId: Id | null) {
    const data = this.read();
    const profile = data.profiles[profileId];
    if (
      !profile ||
      (splitId && data.splits[splitId]?.profileId !== profileId)
    ) {
      return;
    }
    data.profiles[profileId] = {
      ...profile,
      activeSplitId: splitId,
      updatedAt: now(),
    };
    this.write(data);
  }
  deleteSplit(splitId: Id) {
    const data = this.read();
    const split = data.splits[splitId];
    if (!split) {
      return;
    }
    delete data.splits[splitId];
    const profile = data.profiles[split.profileId];
    if (profile?.activeSplitId === splitId) {
      data.profiles[profile.id] = {
        ...profile,
        activeSplitId: null,
        updatedAt: now(),
      };
    }
    this.write(data);
  }
  saveWorkout(input: {
    id?: Id;
    profileId: Id;
    name: string;
    exercises: WorkoutExercise[];
  }) {
    const data = this.read();
    const existing = input.id ? data.workouts[input.id] : undefined;
    const duplicate = Object.values(data.workouts).some(
      (workout) =>
        workout.profileId === input.profileId &&
        workout.id !== existing?.id &&
        nameKey(workout.name) === nameKey(input.name),
    );

    if (!cleanName(input.name) || duplicate) {
      return null;
    }

    const stamp = now();
    const workout: Workout = {
      id: existing?.id ?? id(),
      profileId: input.profileId,
      name: cleanName(input.name),
      exercises: input.exercises,
      createdAt: existing?.createdAt ?? stamp,
      updatedAt: stamp,
    };
    data.workouts[workout.id] = workout;
    this.write(data);
    return workout;
  }
  deleteWorkout(workoutId: Id) {
    const data = this.read();
    delete data.workouts[workoutId];
    for (const split of Object.values(data.splits))
      for (const day of weekdays)
        if (split.schedule[day] === workoutId) {
          split.schedule[day] = null;
        }
    this.write(data);
  }
  saveExercise(
    profileId: Id,
    name: string,
    trackingType: TrackingType = "weight_reps",
    primaryMuscleGroup?: MuscleGroup,
    secondaryMuscleGroups: MuscleGroup[] = [],
    equipment?: Equipment,
    instructions?: string,
  ) {
    const data = this.read();
    const exerciseKey = getExerciseKey(name, equipment);
    const found = Object.values(data.exercises).find(
      (exercise) =>
        (exercise.source === "builtin" || exercise.profileId === profileId) &&
        getExerciseKey(exercise.name, exercise.equipment) === exerciseKey,
    );
    if (found) {
      return found;
    }
    const exercise: ExerciseDefinition = {
      id: id(),
      profileId,
      name: name.trim(),
      primaryMuscleGroup,
      secondaryMuscleGroups: [
        ...new Set(
          secondaryMuscleGroups.filter(
            (muscleGroup) => muscleGroup !== primaryMuscleGroup,
          ),
        ),
      ],
      equipment,
      source: "custom",
      trackingType,
      instructions: instructions?.trim() || undefined,
    };
    data.exercises[exercise.id] = exercise;
    this.write(data);
    return exercise;
  }
  deleteExercise(profileId: Id, exerciseId: Id) {
    const data = this.read();
    const exercise = data.exercises[exerciseId];

    if (exercise?.source !== "custom" || exercise.profileId !== profileId) {
      return;
    }

    delete data.exercises[exerciseId];

    for (const workout of Object.values(data.workouts)) {
      workout.exercises = workout.exercises.filter(
        (item) => item.exerciseId !== exerciseId,
      );
    }

    for (const preferences of Object.values(data.exercisePreferences)) {
      preferences.favoriteExerciseIds = preferences.favoriteExerciseIds.filter(
        (id) => id !== exerciseId,
      );
      preferences.recentExerciseIds = preferences.recentExerciseIds.filter(
        (id) => id !== exerciseId,
      );
    }

    this.write(data);
  }
  toggleFavoriteExercise(profileId: Id, exerciseId: Id) {
    const data = this.read();
    const preferences = data.exercisePreferences[profileId] ?? {
      favoriteExerciseIds: [],
      recentExerciseIds: [],
    };
    const isFavorite = preferences.favoriteExerciseIds.includes(exerciseId);

    data.exercisePreferences[profileId] = {
      ...preferences,
      favoriteExerciseIds: isFavorite
        ? preferences.favoriteExerciseIds.filter((id) => id !== exerciseId)
        : [...preferences.favoriteExerciseIds, exerciseId],
    };
    this.write(data);
  }
  recordRecentExercises(profileId: Id, exerciseIds: Id[]) {
    const data = this.read();
    const preferences = data.exercisePreferences[profileId] ?? {
      favoriteExerciseIds: [],
      recentExerciseIds: [],
    };
    const recentExerciseIds = [
      ...exerciseIds,
      ...preferences.recentExerciseIds.filter(
        (exerciseId) => !exerciseIds.includes(exerciseId),
      ),
    ].slice(0, 8);

    data.exercisePreferences[profileId] = {
      ...preferences,
      recentExerciseIds,
    };
    this.write(data);
  }
  startWorkoutSession(profileId: Id, workoutId: Id) {
    const data = this.read();
    const workout = data.workouts[workoutId];

    if (!workout || workout.profileId !== profileId) {
      return null;
    }

    const activeSession = Object.values(data.workoutSessions)
      .filter(
        (session) =>
          session.profileId === profileId &&
          session.workoutId === workoutId &&
          !session.completedAt,
      )
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];

    if (activeSession) {
      return activeSession;
    }

    const previousSessions = Object.values(data.workoutSessions);
    const session: WorkoutSession = {
      id: id(),
      profileId,
      workoutId,
      workoutName: workout.name,
      startedAt: now(),
      pausedAt: null,
      accumulatedPausedSeconds: 0,
      completedAt: null,
      currentExerciseIndex: 0,
      restEndsAt: null,
      version: 0,
      exercises: workout.exercises.map((item) => {
        const trackingType =
          item.trackingType ??
          data.exercises[item.exerciseId]?.trackingType ??
          "weight_reps";
        const workingWeight =
          trackingType === "weight_reps"
            ? (getPersonalRecordWeight(
                previousSessions,
                profileId,
                item.exerciseId,
                item.weightUnit ?? "lb",
              ) ?? item.weight)
            : undefined;

        return {
          id: id(),
          templateExerciseId: item.id,
          exerciseId: item.exerciseId,
          exerciseName:
            data.exercises[item.exerciseId]?.name ?? "Unavailable exercise",
          target: item.reps,
          restSeconds: item.restSeconds,
          plannedWeight: item.weight,
          weightUnit: item.weightUnit ?? "lb",
          notes: item.notes,
          trackingType,
          targetDurationSeconds: item.durationSeconds,
          sets: Array.from({ length: item.sets }, (_, index) => ({
            setNumber: index + 1,
            actualWeight: workingWeight,
          })),
        };
      }),
    };

    data.workoutSessions[session.id] = session;
    this.write(data);
    return session;
  }
  pauseWorkoutSession(sessionId: Id) {
    const data = this.read();
    const session = data.workoutSessions[sessionId];

    if (!session || session.completedAt || session.pausedAt) {
      return session ?? null;
    }

    session.pausedAt = now();
    session.version = (session.version ?? 0) + 1;
    data.workoutSessions[sessionId] = session;
    this.write(data);
    return session;
  }
  resumeWorkoutSession(sessionId: Id) {
    const data = this.read();
    const session = data.workoutSessions[sessionId];

    if (!session || session.completedAt || !session.pausedAt) {
      return session ?? null;
    }

    const pausedSeconds = Math.max(
      0,
      Math.floor((Date.now() - new Date(session.pausedAt).getTime()) / 1000),
    );
    session.accumulatedPausedSeconds =
      (session.accumulatedPausedSeconds ?? 0) + pausedSeconds;
    session.pausedAt = null;
    session.version = (session.version ?? 0) + 1;
    data.workoutSessions[sessionId] = session;
    this.write(data);
    return session;
  }
  saveWorkoutSession(session: WorkoutSession): SaveWorkoutSessionResult {
    const data = this.read();
    const storedSession = data.workoutSessions[session.id];

    if (!storedSession || storedSession.completedAt) {
      return { status: "unavailable", session: null };
    }

    if ((storedSession.version ?? 0) !== (session.version ?? 0)) {
      // The caller's in-memory snapshot is stale relative to what's now
      // persisted (e.g. another browser tab saved in the meantime). Reject
      // the write instead of overwriting newer progress, and hand back the
      // latest persisted session so the caller can refresh to it.
      return { status: "conflict", session: storedSession };
    }

    const savedSession: WorkoutSession = {
      ...session,
      version: (session.version ?? 0) + 1,
    };
    data.workoutSessions[session.id] = savedSession;
    this.write(data);
    return { status: "saved", session: savedSession };
  }
  discardWorkoutSession(sessionId: Id) {
    const data = this.read();
    const session = data.workoutSessions[sessionId];

    if (!session || session.completedAt) {
      return false;
    }

    for (const candidate of Object.values(data.workoutSessions)) {
      if (
        candidate.profileId === session.profileId &&
        candidate.workoutId === session.workoutId &&
        !candidate.completedAt
      ) {
        delete data.workoutSessions[candidate.id];
      }
    }

    this.write(data);
    return true;
  }
  deleteWorkoutHistoryEntry(sessionId: Id) {
    const data = this.read();
    const session = data.workoutSessions[sessionId];

    if (!session?.completedAt) {
      return false;
    }

    delete data.workoutSessions[sessionId];
    this.write(data);
    return true;
  }
  finishWorkoutSession(sessionId: Id) {
    const data = this.read();
    const session = data.workoutSessions[sessionId];

    if (!session || session.completedAt) {
      return null;
    }

    const completedAt = now();

    for (const candidate of Object.values(data.workoutSessions)) {
      if (
        candidate.profileId === session.profileId &&
        candidate.workoutId === session.workoutId &&
        !candidate.completedAt
      ) {
        data.workoutSessions[candidate.id] = {
          ...candidate,
          completedAt,
          restEndsAt: null,
          version: (candidate.version ?? 0) + 1,
        };
      }
    }

    const completedSession = data.workoutSessions[sessionId];
    this.write(data);
    return completedSession;
  }
}

export const repository: KinEthicRepository = new LocalStorageRepository();

export const newWorkoutExercise = (
  exerciseId: Id,
  trackingType?: TrackingType,
): WorkoutExercise => ({
  id: id(),
  exerciseId,
  sets: trackingType === "other" ? 1 : 3,
  reps: { kind: "range", min: 8, max: 12 } as RepTarget,
  restSeconds: 90,
  trackingType,
  ...(trackingType === "duration" ? { durationSeconds: 60 } : {}),
});
