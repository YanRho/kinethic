"use client";

import { useState } from "react";
import { DayKey, Id, Workout, dayLabel, nameKey } from "@/lib/kinethic/domain";
import { repository } from "@/lib/kinethic/repository";
import { ActionButton, AppInput, Surface } from "@/components/kinethic-ui";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";

export function WorkoutAssignmentSheet({
  profileId,
  day,
  workouts,
  currentWorkoutId,
  onAssign,
  onClose,
}: {
  profileId: Id;
  day: DayKey | null;
  workouts: Workout[];
  currentWorkoutId: Id | null;
  onAssign: (workoutId: Id | null) => void;
  onClose: () => void;
}) {
  const [newWorkoutName, setNewWorkoutName] = useState("");
  const duplicateWorkoutName = workouts.some(
    (workout) => nameKey(workout.name) === nameKey(newWorkoutName),
  );

  const close = () => {
    setNewWorkoutName("");
    onClose();
  };
  const assign = (workoutId: Id | null) => {
    setNewWorkoutName("");
    onAssign(workoutId);
  };
  const createAndAssign = () => {
    if (!newWorkoutName.trim() || duplicateWorkoutName) return;
    const workout = repository.saveWorkout({
      profileId,
      name: newWorkoutName,
      exercises: [],
    });
    if (workout) assign(workout.id);
  };

  return (
    <Sheet open={Boolean(day)} onOpenChange={(open) => !open && close()}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className="profile-overlay h-dvh max-h-dvh overflow-y-auto border-(--profile-border) bg-(--profile-background) px-4 py-5 text-white"
      >
        {day && (
          <div className="mx-auto w-full max-w-md">
            <div className="flex items-center justify-between">
              <div>
                <p className="eyebrow">{dayLabel(day)}</p>
                <SheetTitle className="mt-1 text-xl font-semibold text-white">
                  Assign workout
                </SheetTitle>
              </div>
              <ActionButton onClick={close}>Close</ActionButton>
            </div>
            <div className="mt-6 space-y-3">
              {workouts.map((workout) => (
                <ActionButton
                  tone="ghost"
                  key={workout.id}
                  className="panel flex min-h-16 w-full items-center justify-between px-4 text-left"
                  onClick={() => assign(workout.id)}
                >
                  <span>
                    <span className="block font-semibold">
                      {workout.name}
                    </span>
                    <span className="mt-1 block text-xs text-slate-500">
                      {workout.exercises.length} exercises
                    </span>
                  </span>
                  <span>→</span>
                </ActionButton>
              ))}
            </div>
            <Surface className="mt-6 p-4">
              <h3 className="font-semibold">Create a new workout</h3>
              <p className="mt-1 text-sm text-slate-400">
                Create it now, then add exercises from the workout library.
              </p>
              <label className="field mt-4">
                <span>Workout name</span>
                <AppInput
                  value={newWorkoutName}
                  onChange={(e) => setNewWorkoutName(e.target.value)}
                  placeholder="Iron Forge"
                  aria-invalid={duplicateWorkoutName}
                />
              </label>
              {duplicateWorkoutName && (
                <p className="mt-2 text-sm text-red-200">
                  A workout with this name already exists.
                </p>
              )}
              <ActionButton
                tone="primary"
                disabled={!newWorkoutName.trim() || duplicateWorkoutName}
                onClick={createAndAssign}
                className="mt-3"
              >
                Create and assign
              </ActionButton>
            </Surface>
            {currentWorkoutId && (
              <ActionButton
                tone="danger"
                onClick={() => assign(null)}
                className="mt-4 w-full"
              >
                Make this a rest day
              </ActionButton>
            )}
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
