"use client";

import { useMemo, useState } from "react";
import { Info, ListFilter, XIcon } from "lucide-react";
import {
  Equipment,
  ExerciseDefinition,
  Id,
  MuscleGroup,
  TrackingType,
  equipmentOptions,
  muscleGroupOptions,
} from "@/lib/kinethic/domain";
import {
  suggestTrackingType,
  trackingTypeOptions,
} from "@/lib/kinethic/exercise-defaults";
import { useKinEthicData } from "@/lib/kinethic/hooks";
import { repository } from "@/lib/kinethic/repository";
import { getProfileThemeStyle } from "@/app/_components/ui";
import { ConfirmAction } from "@/components/confirm-action";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ActionButton,
  AppInput,
  AppTextarea,
  Surface,
} from "@/components/kinethic-ui";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Command, CommandInput } from "@/components/ui/command";
import {
  MAX_EXERCISES_PER_PRIMARY_MUSCLE,
  MAX_EXERCISES_PER_WORKOUT,
  countPrimaryMuscles,
  validateExerciseAddition,
} from "@/lib/kinethic/workout-validation";

type ExercisePickerProps = {
  profileId: Id;
  existingExerciseIds: Id[];
  onAdd(exercises: ExerciseDefinition[], notes?: string): void;
  onClose(): void;
  onDelete?(exerciseId: Id): void;
};

const describeExercise = (exercise: ExerciseDefinition) => {
  const parts: string[] = [];
  if (exercise.equipment) parts.push(exercise.equipment);
  if (exercise.primaryMuscleGroup)
    parts.push(`Targets ${exercise.primaryMuscleGroup}`);
  return parts.length > 0 ? parts.join(" · ") : "No equipment or target area set";
};

type ExerciseSectionProps = {
  title: string;
  exercises: ExerciseDefinition[];
  selectedIds: Id[];
  favoriteIds: Id[];
  onSelect(exerciseId: Id): void;
  onFavorite(exerciseId: Id): void;
  onDelete(exercise: ExerciseDefinition): void;
  onDetails(exercise: ExerciseDefinition): void;
  getUnavailableReason(exercise: ExerciseDefinition): string | null;
  emptyMessage: string;
};

function ExerciseSection({
  title,
  exercises,
  selectedIds,
  favoriteIds,
  onSelect,
  onFavorite,
  onDelete,
  onDetails,
  getUnavailableReason,
  emptyMessage,
}: ExerciseSectionProps) {
  return (
    <section className="mt-7">
      <h2 className="text-sm font-semibold text-slate-300">{title}</h2>
      {exercises.length === 0 ? (
        <Surface className="mt-3 p-5 text-sm text-slate-400">
          {emptyMessage}
        </Surface>
      ) : (
        <div className="mt-3 space-y-2">
          {exercises.map((exercise) => {
            const selectionIndex = selectedIds.indexOf(exercise.id);
            const selected = selectionIndex >= 0;
            const favorite = favoriteIds.includes(exercise.id);
            const unavailableReason = selected
              ? null
              : getUnavailableReason(exercise);

            return (
              <Surface
                className={`flex min-h-18 flex-row items-center gap-2 p-2 ${selected ? "theme-accent-surface" : ""} ${unavailableReason ? "opacity-60" : ""}`}
                key={`${title}:${exercise.id}`}
              >
                <ActionButton
                  tone="ghost"
                  type="button"
                  className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl p-2 text-left"
                  onClick={() => onSelect(exercise.id)}
                  disabled={Boolean(unavailableReason)}
                  title={unavailableReason ?? undefined}
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-sm font-semibold ${selected ? "border-(--profile-accent) bg-(--profile-accent) text-(--profile-primary-text)" : "border-(--profile-border) text-slate-400"}`}
                  >
                    {selected ? selectionIndex + 1 : "+"}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">
                      {exercise.name}
                    </span>
                    <span className="mt-1 block truncate text-xs text-slate-400">
                      {describeExercise(exercise)}
                    </span>
                    {unavailableReason && (
                      <span className="mt-1 block text-xs leading-5 text-amber-200">
                        {unavailableReason}
                      </span>
                    )}
                  </span>
                </ActionButton>
                <ActionButton
                  tone="ghost"
                  type="button"
                  aria-label={`${exercise.name} details`}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-400"
                  onClick={() => onDetails(exercise)}
                >
                  <Info aria-hidden="true" className="h-5 w-5" />
                </ActionButton>
                <ActionButton
                  tone="ghost"
                  type="button"
                  aria-label={
                    favorite ? "Remove from favorites" : "Add to favorites"
                  }
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-xl ${favorite ? "theme-accent-text" : "text-slate-500"}`}
                  onClick={() => onFavorite(exercise.id)}
                >
                  {favorite ? "★" : "☆"}
                </ActionButton>
                {exercise.source === "custom" && (
                  <ConfirmAction
                    trigger={
                      <ActionButton
                        tone="ghost"
                        type="button"
                        aria-label={`Delete ${exercise.name}`}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-lg text-red-300 transition hover:bg-red-300/10"
                      >
                        ×
                      </ActionButton>
                    }
                    title={`Delete ${exercise.name}?`}
                    description="It will also be removed from saved workouts, favorites, and recent exercises."
                    actionLabel="Delete exercise"
                    destructive
                    onConfirm={() => onDelete(exercise)}
                  />
                )}
              </Surface>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function ExercisePicker({
  profileId,
  existingExerciseIds,
  onAdd,
  onClose,
  onDelete,
}: ExercisePickerProps) {
  const data = useKinEthicData();
  const profile = data.profiles[profileId];
  const [query, setQuery] = useState("");
  const [muscleFilter, setMuscleFilter] = useState<"All" | MuscleGroup>("All");
  const [equipmentFilter, setEquipmentFilter] = useState<"All" | Equipment>(
    "All",
  );
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [quickFilter, setQuickFilter] = useState<
    "all" | "recent" | "favorites" | "mine"
  >("all");
  const [detailsExercise, setDetailsExercise] =
    useState<ExerciseDefinition | null>(null);
  const [selectedIds, setSelectedIds] = useState<Id[]>([]);
  const [limitMessage, setLimitMessage] = useState<string | null>(null);
  const [creatingCustom, setCreatingCustom] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customPrimaryMuscle, setCustomPrimaryMuscle] = useState<
    MuscleGroup | ""
  >("");
  const [customSecondaryMuscles, setCustomSecondaryMuscles] = useState<
    MuscleGroup[]
  >([]);
  const [customEquipment, setCustomEquipment] = useState<Equipment | "">("");
  const [customInstructions, setCustomInstructions] = useState("");
  const [customNotes, setCustomNotes] = useState("");
  const [customTrackingTypeOverride, setCustomTrackingTypeOverride] =
    useState<TrackingType | null>(null);
  const suggestedTrackingType = suggestTrackingType(
    customName,
    customEquipment || undefined,
  );
  const customTrackingType =
    customTrackingTypeOverride ?? suggestedTrackingType;
  const exercises = useMemo(
    () =>
      Object.values(data.exercises)
        .filter(
          (exercise) =>
            exercise.source === "builtin" ||
            exercise.profileId === profileId,
        )
        .sort((a, b) => a.name.localeCompare(b.name)),
    [data.exercises, profileId],
  );
  const preferences = data.exercisePreferences[profileId] ?? {
    favoriteExerciseIds: [],
    recentExerciseIds: [],
  };
  const existingExercises = existingExerciseIds
    .map((exerciseId) => data.exercises[exerciseId])
    .filter((exercise): exercise is ExerciseDefinition => Boolean(exercise));
  const selectedExercises = selectedIds
    .filter((exerciseId) => !existingExerciseIds.includes(exerciseId))
    .map((exerciseId) => data.exercises[exerciseId])
    .filter((exercise): exercise is ExerciseDefinition => Boolean(exercise));
  const prospectiveExercises = [...existingExercises, ...selectedExercises];
  const primaryCounts = countPrimaryMuscles(prospectiveExercises);
  const muscleGroups = ["All", ...muscleGroupOptions] as const;
  const equipmentTypes = ["All", ...equipmentOptions] as const;
  const filteredExercises = exercises.filter((exercise) => {
    const q = query.trim().toLocaleLowerCase();
    const matchesQuery =
      !q ||
      exercise.name.toLocaleLowerCase().includes(q) ||
      (exercise.aliases ?? []).some((alias) =>
        alias.toLocaleLowerCase().includes(q),
      );
    const matchesMuscle =
      muscleFilter === "All" ||
      exercise.primaryMuscleGroup === muscleFilter ||
      exercise.secondaryMuscleGroups.includes(muscleFilter);
    const matchesEquipment =
      equipmentFilter === "All" || exercise.equipment === equipmentFilter;

    return matchesQuery && matchesMuscle && matchesEquipment;
  });
  const recentExercises = preferences.recentExerciseIds
    .map((exerciseId) => data.exercises[exerciseId])
    .filter((exercise): exercise is ExerciseDefinition =>
      filteredExercises.some((candidate) => candidate.id === exercise?.id),
    );
  const favoriteExercises = preferences.favoriteExerciseIds
    .map((exerciseId) => data.exercises[exerciseId])
    .filter((exercise): exercise is ExerciseDefinition =>
      filteredExercises.some((candidate) => candidate.id === exercise?.id),
    );
  const myExercises = filteredExercises.filter(
    (exercise) => exercise.source === "custom",
  );
  const quickFilters = [
    { value: "all", label: "All", exercises: filteredExercises },
    { value: "recent", label: "Recent", exercises: recentExercises },
    { value: "favorites", label: "Favorites", exercises: favoriteExercises },
    { value: "mine", label: "My Exercises", exercises: myExercises },
  ] as const;
  const activeQuickFilter =
    quickFilters.find((filter) => filter.value === quickFilter) ??
    quickFilters[0];
  const trimmedQuery = query.trim();
  const showCreateFromSearch =
    quickFilter === "all" &&
    trimmedQuery.length > 0 &&
    filteredExercises.length === 0;

  const openCreateDialog = (prefillName: string) => {
    setCustomName(prefillName);
    setCreatingCustom(true);
  };
  const toggleSelection = (exerciseId: Id) => {
    if (selectedIds.includes(exerciseId)) {
      return;
    }

    const exercise = data.exercises[exerciseId];
    if (!exercise) return;
    const validation = validateExerciseAddition(
      prospectiveExercises,
      exercise,
    );
    if (!validation.allowed) {
      setLimitMessage(validation.message);
      return;
    }

    setSelectedIds((current) => [...current, exerciseId]);
    repository.recordRecentExercises(profileId, [exerciseId]);
    onAdd([exercise]);
    setLimitMessage(null);
  };
  const deleteCustomExercise = (exercise: ExerciseDefinition) => {
    setSelectedIds((current) =>
      current.filter((exerciseId) => exerciseId !== exercise.id),
    );
    repository.deleteExercise(profileId, exercise.id);
    onDelete?.(exercise.id);
  };
  const toggleCustomSecondaryMuscle = (muscleGroup: MuscleGroup) => {
    setCustomSecondaryMuscles((current) =>
      current.includes(muscleGroup)
        ? current.filter((item) => item !== muscleGroup)
        : [...current, muscleGroup],
    );
  };
  const createCustomExercise = () => {
    if (!customName.trim()) {
      return;
    }

    const exercise = repository.saveExercise(
      profileId,
      customName,
      customTrackingType,
      customPrimaryMuscle || undefined,
      customSecondaryMuscles,
      customEquipment || undefined,
      customInstructions,
    );

    const validation = validateExerciseAddition(
      prospectiveExercises,
      exercise,
    );
    if (validation.allowed) {
      setSelectedIds((current) =>
        current.includes(exercise.id) ? current : [...current, exercise.id],
      );
      repository.recordRecentExercises(profileId, [exercise.id]);
      onAdd([exercise], customNotes.trim() || undefined);
      setLimitMessage(null);
    } else {
      setLimitMessage(validation.message);
    }
    setCreatingCustom(false);
    setCustomName("");
    setCustomPrimaryMuscle("");
    setCustomSecondaryMuscles([]);
    setCustomEquipment("");
    setCustomInstructions("");
    setCustomNotes("");
    setCustomTrackingTypeOverride(null);
  };
  const sectionProps = {
    selectedIds,
    favoriteIds: preferences.favoriteExerciseIds,
    onSelect: toggleSelection,
    onFavorite: (exerciseId: Id) =>
      repository.toggleFavoriteExercise(profileId, exerciseId),
    onDelete: deleteCustomExercise,
    onDetails: setDetailsExercise,
    getUnavailableReason: (exercise: ExerciseDefinition) => {
      const validation = validateExerciseAddition(
        prospectiveExercises,
        exercise,
      );
      return validation.allowed ? null : validation.message;
    },
  };

  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        showCloseButton={false}
        style={profile ? getProfileThemeStyle(profile.accent) : undefined}
        className="profile-theme profile-overlay h-dvh w-[calc(100%-1rem)] max-w-none gap-0 overflow-hidden border-(--profile-border) bg-(--profile-background) p-0 text-white sm:w-[min(90vw,32rem)] sm:max-w-lg"
      >
        <SheetHeader className="shrink-0 border-b border-(--profile-border) bg-(--profile-background) px-4 py-4 text-left sm:px-6">
          <div className="flex min-h-11 items-center justify-between gap-3">
            <SheetTitle className="text-xl font-semibold text-white">
              Add exercises
            </SheetTitle>
            <SheetClose asChild>
              <ActionButton
                tone="ghost"
                type="button"
                size="icon-lg"
                aria-label="Close add exercises"
                className="!size-10 !min-h-10 !border-0 !bg-transparent !p-0 text-red-400 hover:!bg-red-500/15 hover:text-red-200"
              >
                <XIcon aria-hidden="true" className="size-5" />
              </ActionButton>
            </SheetClose>
          </div>
          <Command shouldFilter={false} className="mt-4 bg-transparent">
            <CommandInput
              autoFocus
              value={query}
              onValueChange={setQuery}
              placeholder="Search exercises"
              aria-label="Search exercises"
            />
          </Command>
          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            <span className="rounded-full border border-(--profile-border) px-3 py-1.5 font-semibold text-slate-300">
              Exercises: {prospectiveExercises.length} /{" "}
              {MAX_EXERCISES_PER_WORKOUT}
            </span>
            {muscleGroupOptions.map((muscleGroup) => {
              const count = primaryCounts[muscleGroup] ?? 0;
              return count > 0 ? (
                <span
                  key={muscleGroup}
                  className={`rounded-full border px-3 py-1.5 font-semibold ${count >= MAX_EXERCISES_PER_PRIMARY_MUSCLE ? "border-amber-300/30 bg-amber-300/8 text-amber-200" : "border-(--profile-border) text-slate-400"}`}
                >
                  {muscleGroup}: {count} /{" "}
                  {MAX_EXERCISES_PER_PRIMARY_MUSCLE}
                </span>
              ) : null;
            })}
          </div>
          {limitMessage && (
            <p
              role="alert"
              className="mt-3 rounded-xl border border-amber-300/25 bg-amber-300/8 px-3 py-2 text-sm leading-6 text-amber-100"
            >
              {limitMessage}
            </p>
          )}
        </SheetHeader>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-6 sm:px-6">
          <ActionButton
            tone="primary"
            type="button"
            className="mt-5"
            onClick={() => openCreateDialog("")}
          >
            + Create Exercise
          </ActionButton>

        <div
          role="group"
          aria-label="Quick filters"
          className="mt-5 flex flex-wrap gap-2"
        >
          {quickFilters.map((filter) => (
            <ActionButton
              key={filter.value}
              tone={quickFilter === filter.value ? "primary" : "secondary"}
              type="button"
              aria-pressed={quickFilter === filter.value}
              className="min-h-10 w-auto rounded-full px-4 text-sm"
              onClick={() => setQuickFilter(filter.value)}
            >
              {filter.label}
            </ActionButton>
          ))}
        </div>

        <div className="mt-4">
          <ActionButton
            type="button"
            className="w-auto gap-2"
            aria-expanded={filtersOpen}
            aria-controls="exercise-filters"
            onClick={() => setFiltersOpen((open) => !open)}
          >
            <ListFilter aria-hidden="true" className="h-5 w-5" />
            More filters
            {(muscleFilter !== "All" || equipmentFilter !== "All") && (
              <span className="theme-accent-text text-xs">Active</span>
            )}
          </ActionButton>
          {filtersOpen && (
            <Surface
              id="exercise-filters"
              className="panel mt-3 grid gap-3 p-4 sm:grid-cols-2"
            >
              <label className="field">
                <span>Body area</span>
                <Select
                  value={muscleFilter}
                  onValueChange={(value) =>
                    setMuscleFilter(value as "All" | MuscleGroup)
                  }
                >
                  <SelectTrigger className="mt-2 min-h-12 w-full rounded-2xl border-(--profile-border) bg-(--profile-background)">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {muscleGroups.map((muscle) => (
                      <SelectItem key={muscle} value={muscle}>
                        {muscle}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
              <label className="field">
                <span>Equipment</span>
                <Select
                  value={equipmentFilter}
                  onValueChange={(value) =>
                    setEquipmentFilter(value as "All" | Equipment)
                  }
                >
                  <SelectTrigger className="mt-2 min-h-12 w-full rounded-2xl border-(--profile-border) bg-(--profile-background)">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {equipmentTypes.map((equipment) => (
                      <SelectItem key={equipment} value={equipment}>
                        {equipment}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
              {(muscleFilter !== "All" || equipmentFilter !== "All") && (
                <ActionButton
                  type="button"
                  className="sm:col-span-2"
                  onClick={() => {
                    setMuscleFilter("All");
                    setEquipmentFilter("All");
                  }}
                >
                  Clear filters
                </ActionButton>
              )}
            </Surface>
          )}
        </div>

        {showCreateFromSearch ? (
          <section className="mt-7">
            <h2 className="text-sm font-semibold text-slate-300">All</h2>
            <Surface className="mt-3 p-5 text-center">
              <p className="text-sm text-slate-400">
                No exercises match &ldquo;{trimmedQuery}&rdquo;.
              </p>
              <ActionButton
                tone="primary"
                type="button"
                className="mt-4"
                onClick={() => openCreateDialog(trimmedQuery)}
              >
                + Create {trimmedQuery}
              </ActionButton>
            </Surface>
          </section>
        ) : (
          <ExerciseSection
            title={activeQuickFilter.label}
            exercises={activeQuickFilter.exercises}
            emptyMessage={
              quickFilter === "all"
                ? "No exercises match these filters."
                : quickFilter === "recent"
                  ? "Exercises you've recently added will show up here."
                  : quickFilter === "favorites"
                    ? "Tap the star on an exercise to favorite it."
                    : "Exercises you create will show up here."
            }
            {...sectionProps}
          />
        )}
        </div>

        <SheetFooter className="safe-bottom shrink-0 border-t border-(--profile-border) bg-(--profile-background) px-4 pt-4 sm:px-6">
          <ActionButton
            tone="primary"
            type="button"
            onClick={onClose}
          >
            Done
          </ActionButton>
        </SheetFooter>

        <Dialog open={creatingCustom} onOpenChange={setCreatingCustom}>
          <DialogContent
            style={profile ? getProfileThemeStyle(profile.accent) : undefined}
            className="profile-theme max-h-[calc(100dvh-2rem)] overflow-y-auto border-(--profile-border) bg-(--profile-panel) text-white sm:max-w-md"
          >
            <DialogHeader>
              <DialogTitle>Create Custom Exercise</DialogTitle>
              <DialogDescription>
                Add a reusable exercise to your local library.
              </DialogDescription>
            </DialogHeader>
            <label className="field mt-5">
              <span>Name</span>
              <AppInput
                autoFocus
                value={customName}
                onChange={(event) => setCustomName(event.target.value)}
              />
            </label>
            <label className="field mt-4">
              <span>Equipment (optional)</span>
              <Select
                value={customEquipment}
                onValueChange={(value) =>
                  setCustomEquipment(value as Equipment)
                }
              >
                <SelectTrigger className="mt-2 min-h-12 w-full rounded-2xl border-(--profile-border) bg-(--profile-background)">
                  <SelectValue placeholder="Choose equipment" />
                </SelectTrigger>
                <SelectContent>
                  {equipmentOptions.map((equipment) => (
                    <SelectItem key={equipment} value={equipment}>
                      {equipment}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
            <label className="field mt-4">
              <span>Track</span>
              <p className="mt-1 text-xs text-slate-400">
                Suggested based on equipment and name. Change it if this
                exercise should be tracked differently.
              </p>
              <Select
                value={customTrackingType}
                onValueChange={(value) =>
                  setCustomTrackingTypeOverride(value as TrackingType)
                }
              >
                <SelectTrigger className="mt-2 min-h-12 w-full rounded-2xl border-(--profile-border) bg-(--profile-background)">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {trackingTypeOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label} ({option.description})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
            <label className="field mt-4">
              <span>Target area (optional)</span>
              <Select
                value={customPrimaryMuscle}
                onValueChange={(value) => {
                  const muscleGroup = value as MuscleGroup;
                  setCustomPrimaryMuscle(muscleGroup);
                  setCustomSecondaryMuscles((current) =>
                    current.filter((item) => item !== muscleGroup),
                  );
                }}
              >
                <SelectTrigger className="mt-2 min-h-12 w-full rounded-2xl border-(--profile-border) bg-(--profile-background)">
                  <SelectValue placeholder="Choose target area" />
                </SelectTrigger>
                <SelectContent>
                  {muscleGroupOptions.map((muscleGroup) => (
                    <SelectItem key={muscleGroup} value={muscleGroup}>
                      {muscleGroup}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
            <details className="mt-5">
              <summary className="cursor-pointer text-sm font-medium text-slate-300">
                More details
              </summary>
              <fieldset className="mt-3">
                <legend className="text-sm font-medium text-slate-300">
                  Secondary muscle groups
                </legend>
                <div className="mt-2 grid grid-cols-1 gap-2 min-[360px]:grid-cols-2">
                  {muscleGroupOptions
                    .filter(
                      (muscleGroup) => muscleGroup !== customPrimaryMuscle,
                    )
                    .map((muscleGroup) => {
                      const selected =
                        customSecondaryMuscles.includes(muscleGroup);

                      return (
                        <ActionButton
                          tone="ghost"
                          type="button"
                          key={muscleGroup}
                          aria-pressed={selected}
                          className={
                            selected
                              ? "theme-accent-surface min-h-11 rounded-xl border px-3 py-2 text-sm font-semibold"
                              : "min-h-11 rounded-xl border border-(--profile-border) px-3 py-2 text-sm text-slate-300"
                          }
                          onClick={() =>
                            toggleCustomSecondaryMuscle(muscleGroup)
                          }
                        >
                          {muscleGroup}
                        </ActionButton>
                      );
                    })}
                </div>
              </fieldset>
              <label className="field mt-4">
                <span>Instructions</span>
                <AppTextarea
                  rows={3}
                  value={customInstructions}
                  onChange={(event) =>
                    setCustomInstructions(event.target.value)
                  }
                  placeholder="How to perform this exercise…"
                />
              </label>
              <label className="field mt-4">
                <span>Notes</span>
                <AppTextarea
                  rows={2}
                  value={customNotes}
                  onChange={(event) => setCustomNotes(event.target.value)}
                  placeholder="Cues, setup, reminders for this workout…"
                />
              </label>
            </details>
            <div className="mt-5 grid grid-cols-1 gap-3 min-[360px]:grid-cols-2">
              <ActionButton
                type="button"
                onClick={() => setCreatingCustom(false)}
              >
                Cancel
              </ActionButton>
              <ActionButton
                tone="primary"
                type="button"
                disabled={!customName.trim()}
                onClick={createCustomExercise}
              >
                Save &amp; Add to Workout
              </ActionButton>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog
          open={Boolean(detailsExercise)}
          onOpenChange={(open) => !open && setDetailsExercise(null)}
        >
          <DialogContent
            style={profile ? getProfileThemeStyle(profile.accent) : undefined}
            className="profile-theme max-h-[calc(100dvh-2rem)] overflow-y-auto border-(--profile-border) bg-(--profile-panel) text-white sm:max-w-md"
          >
            {detailsExercise && (
              <>
                <DialogHeader>
                  <DialogTitle>{detailsExercise.name}</DialogTitle>
                  <DialogDescription>
                    {describeExercise(detailsExercise)}
                    {detailsExercise.primaryMuscleGroup &&
                    detailsExercise.secondaryMuscleGroups.length > 0
                      ? ` and ${detailsExercise.secondaryMuscleGroups.join(", ")}`
                      : ""}
                  </DialogDescription>
                </DialogHeader>
                {detailsExercise.instructions ? (
                  <p className="mt-2 text-sm leading-6 text-slate-300">
                    {detailsExercise.instructions}
                  </p>
                ) : (
                  <p className="mt-2 text-sm leading-6 text-slate-400">
                    No instructions added for this exercise yet.
                  </p>
                )}
                <ActionButton
                  tone="primary"
                  type="button"
                  className="mt-5"
                  onClick={() => setDetailsExercise(null)}
                >
                  Close
                </ActionButton>
              </>
            )}
          </DialogContent>
        </Dialog>
      </SheetContent>
    </Sheet>
  );
}
