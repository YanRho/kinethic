"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, ChevronRight, Pencil, Trash2 } from "lucide-react";
import { EmptyState, PageShell } from "@/app/_components/ui";
import { DayKey, Id, dayLabel, weekdays } from "@/lib/kinethic/domain";
import { useKinEthicData } from "@/lib/kinethic/hooks";
import { repository } from "@/lib/kinethic/repository";
import { ConfirmAction } from "@/components/confirm-action";
import {
  ActionButton,
  AppInput,
  StatusBadge,
  Surface,
} from "@/components/kinethic-ui";
import { WorkoutAssignmentSheet } from "@/features/splits/workout-assignment-sheet";

export function TrainingScreen({
  profileId,
  initialSplitId,
}: {
  profileId: string;
  initialSplitId?: Id;
}) {
  const data = useKinEthicData();
  const profile = data.profiles[profileId];
  const [selectedSplitId, setSelectedSplitId] = useState<Id | null>(
    initialSplitId ?? null,
  );
  const [selecting, setSelecting] = useState<DayKey | null>(null);
  const [assigningSplitId, setAssigningSplitId] = useState<Id | null>(null);
  const [deletingSplitId, setDeletingSplitId] = useState<Id | null>(null);
  const [renamingSplitId, setRenamingSplitId] = useState<Id | null>(null);
  const [renameValue, setRenameValue] = useState("");

  if (!profile) {
    return (
      <PageShell backHref="/profiles">
        <EmptyState
          eyebrow="Not found"
          title="Profile unavailable"
          body="This profile is not stored in this browser."
        />
      </PageShell>
    );
  }

  const splits = Object.values(data.splits).filter(
    (x) => x.profileId === profileId,
  );
  const workouts = Object.values(data.workouts).filter(
    (x) => x.profileId === profileId,
  );
  const activeSplit =
    profile.activeSplitId &&
    data.splits[profile.activeSplitId]?.profileId === profileId
      ? data.splits[profile.activeSplitId]
      : undefined;
  const selectedSplit =
    selectedSplitId && data.splits[selectedSplitId]?.profileId === profileId
      ? data.splits[selectedSplitId]
      : undefined;
  const viewSplit = selectedSplit ?? activeSplit ?? splits[0];
  const isViewingActive = Boolean(
    viewSplit && viewSplit.id === profile.activeSplitId,
  );
  const assigningSplit =
    assigningSplitId && data.splits[assigningSplitId]?.profileId === profileId
      ? data.splits[assigningSplitId]
      : undefined;
  const deletingSplit =
    deletingSplitId && data.splits[deletingSplitId]?.profileId === profileId
      ? data.splits[deletingSplitId]
      : undefined;

  const selectSplit = (splitId: Id) => {
    setSelectedSplitId(splitId);
    setRenamingSplitId(null);
  };
  const assign = (workoutId: Id | null) => {
    if (selecting && assigningSplit) {
      repository.saveSplit({
        id: assigningSplit.id,
        profileId,
        name: assigningSplit.name,
        schedule: { ...assigningSplit.schedule, [selecting]: workoutId },
      });
    }
    setSelecting(null);
    setAssigningSplitId(null);
  };
  const startRename = () => {
    if (!viewSplit) return;
    setRenamingSplitId(viewSplit.id);
    setRenameValue(viewSplit.name);
  };
  const saveRename = () => {
    if (!viewSplit || !renameValue.trim()) return;
    repository.saveSplit({
      id: viewSplit.id,
      profileId,
      name: renameValue,
      schedule: viewSplit.schedule,
    });
    setRenamingSplitId(null);
  };

  return (
    <PageShell
      backHref={`/today/${profileId}`}
      title="Training"
      profile={profile}
    >
      <div className="pt-7">
        <p className="eyebrow">Plan</p>
        <h1 className="mt-1 text-2xl font-semibold">Training</h1>
      </div>

      <div className="mt-5 flex items-center gap-2 overflow-x-auto pb-1">
        {splits.map((split) => {
          const isViewing = viewSplit?.id === split.id;
          const isActive = split.id === profile.activeSplitId;
          return (
            <ActionButton
              key={split.id}
              tone={isViewing ? "primary" : "secondary"}
              className="min-h-11 w-auto shrink-0 whitespace-nowrap rounded-full px-4"
              onClick={() => selectSplit(split.id)}
            >
              {split.name}
              {isActive && (
                <span aria-hidden="true" className="ml-1.5 text-[10px] opacity-70">
                  ●
                </span>
              )}
            </ActionButton>
          );
        })}
        <ActionButton
          asChild
          tone="ghost"
          className="min-h-11 w-auto shrink-0 rounded-full border border-dashed border-(--profile-border) px-4"
        >
          <Link href={`/profiles/${profileId}/splits/new`}>+ New split</Link>
        </ActionButton>
      </div>

      {splits.length === 0 && (
        <Surface className="mt-4 p-5 text-sm leading-6 text-slate-400">
          Create a split, then tap a weekday below to assign a reusable
          workout to it.
        </Surface>
      )}

      {viewSplit && (
        <>
          <div className="mt-6 flex items-center justify-between gap-3">
            {renamingSplitId === viewSplit.id ? (
              <div className="flex flex-1 items-center gap-2">
                <AppInput
                  autoFocus
                  value={renameValue}
                  onChange={(e) => setRenameValue(e.target.value)}
                  className="flex-1"
                />
                <ActionButton
                  tone="primary"
                  className="w-auto shrink-0 px-3"
                  disabled={!renameValue.trim()}
                  onClick={saveRename}
                >
                  Save
                </ActionButton>
                <ActionButton
                  tone="ghost"
                  className="w-auto shrink-0 px-3"
                  onClick={() => setRenamingSplitId(null)}
                >
                  Cancel
                </ActionButton>
              </div>
            ) : (
              <>
                <h2 className="min-w-0 truncate text-xl font-semibold">
                  {viewSplit.name}
                </h2>
                <div className="flex shrink-0 items-center gap-2">
                  {isViewingActive ? (
                    <StatusBadge className="px-2.5 py-1">Active</StatusBadge>
                  ) : (
                    <ActionButton
                      tone="primary"
                      className="min-h-11 w-auto shrink-0 rounded-xl px-3 text-xs"
                      onClick={() =>
                        repository.setActiveSplit(profileId, viewSplit.id)
                      }
                    >
                      <Check aria-hidden="true" className="h-4 w-4" />
                      Make active
                    </ActionButton>
                  )}
                  <ActionButton
                    tone="ghost"
                    size="icon-lg"
                    className="rounded-xl"
                    aria-label="Rename split"
                    title="Rename split"
                    onClick={startRename}
                  >
                    <Pencil aria-hidden="true" className="h-4 w-4" />
                  </ActionButton>
                  <ConfirmAction
                    open={Boolean(deletingSplitId) && Boolean(deletingSplit)}
                    onOpenChange={(open) =>
                      setDeletingSplitId(open ? viewSplit.id : null)
                    }
                    trigger={
                      <ActionButton
                        tone="ghost"
                        size="icon-lg"
                        className="rounded-xl text-red-200 hover:bg-red-300/10"
                        aria-label="Delete split"
                        title="Delete split"
                      >
                        <Trash2 aria-hidden="true" className="h-4 w-4" />
                      </ActionButton>
                    }
                    title={`Delete ${viewSplit.name}?`}
                    description="Your workouts will remain available, but this split and its schedule will be removed."
                    actionLabel="Delete split"
                    destructive
                    onConfirm={() => {
                      if (deletingSplit) {
                        repository.deleteSplit(deletingSplit.id);
                      }
                      setDeletingSplitId(null);
                    }}
                  />
                </div>
              </>
            )}
          </div>
          <div className="mt-3 space-y-2">
            {weekdays.map((day) => {
              const assignedWorkoutId = viewSplit.schedule[day];
              const workout =
                assignedWorkoutId &&
                data.workouts[assignedWorkoutId]?.profileId === profileId
                  ? data.workouts[assignedWorkoutId]
                  : undefined;
              const isMissingWorkout = Boolean(assignedWorkoutId) && !workout;
              return (
                <button
                  type="button"
                  key={day}
                  onClick={() => {
                    setAssigningSplitId(viewSplit.id);
                    setSelecting(day);
                  }}
                  className="flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/2.5 px-3 text-left sm:px-4"
                >
                  <span className="text-sm font-medium">{dayLabel(day)}</span>
                  <span className="flex min-w-0 flex-1 items-center justify-end gap-2">
                    <span
                      className={`min-w-0 truncate text-right text-sm ${isMissingWorkout ? "text-amber-300" : workout ? "text-slate-300" : "text-slate-600"}`}
                    >
                      {isMissingWorkout
                        ? "Workout unavailable"
                        : (workout?.name ?? "Rest day")}
                    </span>
                    <ChevronRight
                      aria-hidden="true"
                      className="h-4 w-4 shrink-0 text-slate-500"
                    />
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}

      <div className="mt-7 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="eyebrow">Reusable</p>
          <h2 className="mt-1 text-xl font-semibold">Workouts</h2>
        </div>
        <ActionButton asChild>
          <Link href={`/profiles/${profileId}/workouts/new`}>+ New</Link>
        </ActionButton>
      </div>
      <div className="mt-4 space-y-3 pb-10">
        {workouts.length === 0 && (
          <Surface className="p-5 text-sm leading-6 text-slate-400">
            No workouts yet. Create one here or while assigning a day above.
          </Surface>
        )}
        {workouts.map((workout) => (
          <Surface className="h-full min-h-20 p-0" key={workout.id}>
            <div className="flex h-full items-stretch">
              <Link
                href={`/profiles/${profileId}/workouts/${workout.id}/edit`}
                className="flex min-w-0 flex-1 items-center gap-3 p-3 sm:p-4"
              >
                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-semibold">{workout.name}</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {workout.exercises.length}{" "}
                    {workout.exercises.length === 1 ? "exercise" : "exercises"}
                  </p>
                </div>
                <ChevronRight
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0 text-slate-500"
                />
              </Link>
              <div className="flex shrink-0 items-center pr-3 sm:pr-4">
                <ConfirmAction
                  trigger={
                    <ActionButton
                      tone="ghost"
                      size="icon-lg"
                      className="shrink-0 rounded-xl text-red-200 hover:bg-red-300/10"
                      aria-label={`Delete ${workout.name}`}
                      title={`Delete ${workout.name}`}
                    >
                      <Trash2 aria-hidden="true" className="h-4 w-4" />
                    </ActionButton>
                  }
                  title={`Delete ${workout.name}?`}
                  description="It will be removed from every workout split. This action cannot be undone."
                  actionLabel="Delete workout"
                  destructive
                  onConfirm={() => repository.deleteWorkout(workout.id)}
                />
              </div>
            </div>
          </Surface>
        ))}
      </div>

      <WorkoutAssignmentSheet
        profileId={profileId}
        day={assigningSplit ? selecting : null}
        workouts={workouts}
        currentWorkoutId={
          selecting && assigningSplit ? assigningSplit.schedule[selecting] : null
        }
        onAssign={assign}
        onClose={() => {
          setSelecting(null);
          setAssigningSplitId(null);
        }}
      />
    </PageShell>
  );
}
