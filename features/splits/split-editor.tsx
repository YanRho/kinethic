"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, RefreshCw, X } from "lucide-react";
import { EmptyState, PageShell } from "@/app/_components/ui";
import {
  DayKey,
  Id,
  WeeklySchedule,
  dayLabel,
  emptySchedule,
  weekdays,
} from "@/lib/kinethic/domain";
import { useKinEthicData } from "@/lib/kinethic/hooks";
import { repository } from "@/lib/kinethic/repository";
import { ActionButton, AppInput, Surface } from "@/components/kinethic-ui";
import { WorkoutAssignmentSheet } from "./workout-assignment-sheet";

export function SplitEditor({ profileId }: { profileId: Id }) {
  const data = useKinEthicData();
  const router = useRouter();
  const profile = data.profiles[profileId];
  const [name, setName] = useState("");
  const [schedule, setSchedule] = useState<WeeklySchedule>(emptySchedule());
  const [selecting, setSelecting] = useState<DayKey | null>(null);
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

  const workouts = Object.values(data.workouts).filter(
    (x) => x.profileId === profileId,
  );
  const choose = (workoutId: Id | null) => {
    if (selecting) {
      setSchedule((current) => ({
        ...current,
        [selecting]: workoutId,
      }));
    }
    setSelecting(null);
  };
  const submit = (event: FormEvent, activate: boolean) => {
    event.preventDefault();
    if (!name.trim()) {
      return;
    }
    const split = repository.saveSplit({
      profileId,
      name,
      schedule,
    });
    if (!split) {
      return;
    }
    if (activate || !profile.activeSplitId) {
      repository.setActiveSplit(profileId, split.id);
    }
    router.replace(`/profiles/${profileId}/splits?split=${split.id}`);
  };
  return (
    <PageShell
      backHref={`/profiles/${profileId}/splits`}
      title="New split"
      profile={profile}
    >
      <form onSubmit={(e) => submit(e, false)} className="pb-28 pt-6">
        <label className="field">
          <span>Split name</span>
          <AppInput
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Upper / Lower, Push Pull Legs…"
          />
        </label>
        <div className="mt-8">
          <p className="eyebrow">Weekly schedule</p>
          <h1 className="mt-1 text-xl font-semibold">Monday through Sunday</h1>
          <p className="mt-2 text-sm leading-6 text-slate-400">
            Unassigned days are rest days. Workouts stay reusable and
            independent from weekdays.
          </p>
        </div>
        <div className="mt-5 space-y-3">
          {weekdays.map((day) => {
            const workout = schedule[day]
              ? data.workouts[schedule[day]!]
              : undefined;
            return (
              <Surface className="p-4" key={day}>
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      {dayLabel(day)}
                    </p>
                    <h2
                      className={`mt-1 truncate font-semibold ${workout ? "text-white" : "text-slate-400"}`}
                    >
                      {workout?.name ?? "Rest day"}
                    </h2>
                    {schedule[day] && !workout && (
                      <p className="mt-1 text-xs text-amber-300">
                        Referenced workout is unavailable
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <ActionButton
                      type="button"
                      size="icon-lg"
                      aria-label={`${workout ? "Replace" : "Assign"} workout for ${dayLabel(day)}`}
                      title={workout ? "Replace workout" : "Assign workout"}
                      className="rounded-xl border border-(--profile-border)"
                      onClick={() => setSelecting(day)}
                    >
                      {workout ? (
                        <RefreshCw aria-hidden="true" />
                      ) : (
                        <Plus aria-hidden="true" />
                      )}
                    </ActionButton>
                    {schedule[day] && (
                      <ActionButton
                        tone="ghost"
                        type="button"
                        size="icon-lg"
                        aria-label={`Remove workout assignment for ${dayLabel(day)}`}
                        title="Remove assignment"
                        className="rounded-xl border border-red-300/20 text-red-200 hover:bg-red-300/10"
                        onClick={() =>
                          setSchedule((current) => ({
                            ...current,
                            [day]: null,
                          }))
                        }
                      >
                        <X aria-hidden="true" />
                      </ActionButton>
                    )}
                  </div>
                </div>
              </Surface>
            );
          })}
        </div>
        <div className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-[#080b12]/95 px-3 pt-3 backdrop-blur sm:px-4">
          <div className="mx-auto grid max-w-md grid-cols-1 gap-2 min-[360px]:grid-cols-2 sm:gap-3">
            <ActionButton
              disabled={!name.trim()}
              type="submit"
            >
              Save
            </ActionButton>
            <ActionButton
              tone="primary"
              disabled={!name.trim()}
              type="button"
              onClick={(e) => submit(e as unknown as FormEvent, true)}
            >
              Save & activate
            </ActionButton>
          </div>
        </div>
      </form>
      <WorkoutAssignmentSheet
        profileId={profileId}
        day={selecting}
        workouts={workouts}
        currentWorkoutId={selecting ? schedule[selecting] : null}
        onAssign={choose}
        onClose={() => setSelecting(null)}
      />
    </PageShell>
  );
}
