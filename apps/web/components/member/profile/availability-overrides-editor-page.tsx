"use client";

import { useState, useTransition } from "react";

import {
  deleteTutorAvailabilityOverrideForSession,
  saveTutorAvailabilityOverrideForSession
} from "@/lib/member/availability-actions";
import type { TutorAvailabilityEditorData } from "@/lib/member/availability-models";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type AvailabilityOverridesEditorPageProps = {
  initialData: TutorAvailabilityEditorData;
};

type OverrideFormState = {
  localDate: string;
  startTimeLocal: string;
  endTimeLocal: string;
  note: string;
};

function getTodayDateOnly(): string {
  return new Date().toISOString().slice(0, 10);
}

function buildDefaultOverrideForm(): OverrideFormState {
  return {
    localDate: getTodayDateOnly(),
    startTimeLocal: "09:00",
    endTimeLocal: "17:00",
    note: ""
  };
}

export function AvailabilityOverridesEditorPage({
  initialData
}: AvailabilityOverridesEditorPageProps) {
  const [data, setData] = useState(initialData);
  const [overrideForm, setOverrideForm] = useState<OverrideFormState>(
    buildDefaultOverrideForm()
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const timeZone = data.settings.timeZone;
  const slotDurationMinutes = data.settings.slotDurationMinutes;

  function handleResult(
    result: { ok: boolean; message?: string; data?: TutorAvailabilityEditorData },
    successText: string,
    onSuccess?: () => void
  ) {
    if (!result.ok || !result.data) {
      setErrorMessage(result.message ?? "Unable to update blocked times.");
      setSuccessMessage(null);
      return;
    }

    setData(result.data);
    setErrorMessage(null);
    setSuccessMessage(successText);
    onSuccess?.();
  }

  function runMutation(
    task: () => Promise<{ ok: boolean; message?: string; data?: TutorAvailabilityEditorData }>,
    successText: string,
    onSuccess?: () => void
  ) {
    setErrorMessage(null);
    setSuccessMessage(null);

    startTransition(() => {
      void (async () => {
        handleResult(await task(), successText, onSuccess);
      })();
    });
  }

  return (
    <div className="space-y-8">
      {errorMessage ? (
        <Alert variant="destructive">
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      ) : null}

      {successMessage ? (
        <Alert variant="success">
          <AlertDescription>{successMessage}</AlertDescription>
        </Alert>
      ) : null}

      <section className="space-y-4 rounded-3xl border border-[#d4dce4] bg-white p-6">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6d8798]">
            Holidays / Illness
          </p>
          <h2 className="text-2xl font-semibold text-[#1c4966]">Blocked times</h2>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Block periods when you are away, ill, or otherwise unavailable. Matching times remain
            visible on availability grids, but show in red so people can see you are unavailable.
          </p>
        </div>

        <div className="space-y-4 rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4">
          <div className="grid gap-3 md:grid-cols-3">
            <Input
              type="date"
              value={overrideForm.localDate}
              onChange={(event) =>
                setOverrideForm((current) => ({ ...current, localDate: event.target.value }))
              }
            />
            <Input
              type="time"
              value={overrideForm.startTimeLocal}
              onChange={(event) =>
                setOverrideForm((current) => ({
                  ...current,
                  startTimeLocal: event.target.value
                }))
              }
            />
            <Input
              type="time"
              value={overrideForm.endTimeLocal}
              onChange={(event) =>
                setOverrideForm((current) => ({
                  ...current,
                  endTimeLocal: event.target.value
                }))
              }
            />
          </div>

          <Textarea
            rows={3}
            placeholder="Optional note, for example holiday or illness."
            value={overrideForm.note}
            onChange={(event) =>
              setOverrideForm((current) => ({ ...current, note: event.target.value }))
            }
          />

          <Button
            type="button"
            onClick={() =>
              runMutation(
                () =>
                  saveTutorAvailabilityOverrideForSession({
                    timeZone,
                    slotDurationMinutes,
                    localDate: overrideForm.localDate,
                    startTimeLocal: overrideForm.startTimeLocal,
                    endTimeLocal: overrideForm.endTimeLocal,
                    note: overrideForm.note
                  }),
                "Blocked time added.",
                () => setOverrideForm(buildDefaultOverrideForm())
              )
            }
            disabled={isPending}
          >
            Add blocked time
          </Button>

          <div className="space-y-2">
            {data.overrides.length === 0 ? (
              <p className="text-sm text-muted-foreground">No blocked times added yet.</p>
            ) : (
              data.overrides.map((override) => (
                <div
                  key={override.availabilityOverrideId}
                  className="flex flex-col gap-3 rounded-xl border border-[#d4dce4] bg-white px-4 py-3 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-[#1c4966]">
                      {override.localDate} / {override.localStartTime} - {override.localEndTime}
                    </p>
                    {override.note ? (
                      <p className="text-sm text-muted-foreground">{override.note}</p>
                    ) : null}
                  </div>

                  <Button
                    type="button"
                    variant="ghost"
                    className="self-start"
                    onClick={() =>
                      runMutation(
                        () =>
                          deleteTutorAvailabilityOverrideForSession({
                            id: override.availabilityOverrideId
                          }),
                        "Blocked time removed."
                      )
                    }
                    disabled={isPending}
                  >
                    Delete
                  </Button>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
