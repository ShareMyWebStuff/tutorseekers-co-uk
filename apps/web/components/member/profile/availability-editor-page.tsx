"use client";

import { useMemo, useState, useTransition } from "react";

import {
  deleteTutorAvailabilityBlockForSession,
  deleteTutorAvailabilityOverrideForSession,
  deleteTutorAvailabilityRuleForSession,
  saveTutorAvailabilityBlockForSession,
  saveTutorAvailabilityOverrideForSession,
  saveTutorAvailabilityRuleForSession,
  saveTutorAvailabilitySettingsForSession
} from "@/lib/member/availability-actions";
import type {
  TutorAvailabilityBlock,
  TutorAvailabilityEditorData,
  TutorAvailabilityOverride,
  TutorAvailabilityRule
} from "@/lib/member/availability-models";
import { SLOT_DURATION_OPTIONS, WEEKDAY_OPTIONS } from "@/lib/member/availability-models";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type AvailabilityEditorPageProps = {
  initialData: TutorAvailabilityEditorData;
};

type RuleFormState = {
  availabilityRuleId?: number;
  weekday: string;
  startTimeLocal: string;
  endTimeLocal: string;
  effectiveStartDate: string;
  effectiveEndDate: string;
};

type BlockFormState = {
  availabilityBlockId?: number;
  localDate: string;
  startTimeLocal: string;
  endTimeLocal: string;
};

type OverrideFormState = {
  availabilityOverrideId?: number;
  localDate: string;
  startTimeLocal: string;
  endTimeLocal: string;
  note: string;
};

function buildDefaultRuleForm(): RuleFormState {
  return {
    weekday: "1",
    startTimeLocal: "09:00",
    endTimeLocal: "17:00",
    effectiveStartDate: "",
    effectiveEndDate: ""
  };
}

function buildDefaultBlockForm(): BlockFormState {
  return {
    localDate: "",
    startTimeLocal: "09:00",
    endTimeLocal: "12:00"
  };
}

function buildDefaultOverrideForm(): OverrideFormState {
  return {
    localDate: "",
    startTimeLocal: "09:00",
    endTimeLocal: "12:00",
    note: ""
  };
}

function weekdayLabel(weekday: number): string {
  return WEEKDAY_OPTIONS.find((option) => option.value === weekday)?.label ?? "Unknown";
}

function describeDateRange(startDate: string | null, endDate: string | null): string {
  if (!startDate && !endDate) {
    return "Ongoing";
  }

  if (startDate && endDate) {
    return `${startDate} to ${endDate}`;
  }

  if (startDate) {
    return `From ${startDate}`;
  }

  return `Until ${endDate}`;
}

export function AvailabilityEditorPage({ initialData }: AvailabilityEditorPageProps) {
  const [data, setData] = useState(initialData);
  const [timeZone, setTimeZone] = useState(initialData.settings.timeZone);
  const [slotDurationMinutes, setSlotDurationMinutes] = useState(
    String(initialData.settings.slotDurationMinutes)
  );
  const [ruleForm, setRuleForm] = useState<RuleFormState>(buildDefaultRuleForm());
  const [blockForm, setBlockForm] = useState<BlockFormState>(buildDefaultBlockForm());
  const [overrideForm, setOverrideForm] = useState<OverrideFormState>(buildDefaultOverrideForm());
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const groupedPreviewSlots = useMemo(() => {
    const grouped = new Map<string, string[]>();

    for (const slot of data.previewSlots) {
      const existing = grouped.get(slot.localDate) ?? [];
      existing.push(`${slot.localStartTime} - ${slot.localEndTime}`);
      grouped.set(slot.localDate, existing);
    }

    return [...grouped.entries()];
  }, [data.previewSlots]);

  function handleResult(
    result: { ok: boolean; message?: string; data?: TutorAvailabilityEditorData },
    successText: string,
    onSuccess?: () => void
  ) {
    if (!result.ok || !result.data) {
      setErrorMessage(result.message ?? "Unable to update availability.");
      setSuccessMessage(null);
      return;
    }

    setData(result.data);
    setTimeZone(result.data.settings.timeZone);
    setSlotDurationMinutes(String(result.data.settings.slotDurationMinutes));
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

  function setRuleForEdit(rule: TutorAvailabilityRule) {
    setRuleForm({
      availabilityRuleId: rule.availabilityRuleId,
      weekday: String(rule.weekday),
      startTimeLocal: rule.startTimeLocal,
      endTimeLocal: rule.endTimeLocal,
      effectiveStartDate: rule.effectiveStartDate ?? "",
      effectiveEndDate: rule.effectiveEndDate ?? ""
    });
  }

  function setBlockForEdit(block: TutorAvailabilityBlock) {
    setBlockForm({
      availabilityBlockId: block.availabilityBlockId,
      localDate: block.localDate,
      startTimeLocal: block.localStartTime,
      endTimeLocal: block.localEndTime
    });
  }

  function setOverrideForEdit(override: TutorAvailabilityOverride) {
    setOverrideForm({
      availabilityOverrideId: override.availabilityOverrideId,
      localDate: override.localDate,
      startTimeLocal: override.localStartTime,
      endTimeLocal: override.localEndTime,
      note: override.note ?? ""
    });
  }

  return (
    <div className="space-y-8">
      <section className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
        <div className="space-y-4 rounded-xl border border-[#d4dce4] bg-[#f8fafc] p-5">
          <div>
            <h2 className="text-lg font-semibold text-[#1c4966]">Scheduling defaults</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              All availability is interpreted using this time zone and slot length.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="availability-time-zone">Time zone</Label>
              <Input
                id="availability-time-zone"
                value={timeZone}
                onChange={(event) => setTimeZone(event.target.value)}
                placeholder="Europe/London"
                disabled={isPending}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="availability-slot-duration">Lesson slot length</Label>
              <select
                id="availability-slot-duration"
                value={slotDurationMinutes}
                onChange={(event) => setSlotDurationMinutes(event.target.value)}
                disabled={isPending}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                {SLOT_DURATION_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end">
            <Button
              type="button"
              onClick={() =>
                runMutation(
                  () =>
                    saveTutorAvailabilitySettingsForSession({
                      timeZone,
                      slotDurationMinutes: Number.parseInt(slotDurationMinutes, 10)
                    }),
                  "Availability settings saved."
                )
              }
              disabled={isPending}
            >
              Save settings
            </Button>
          </div>
        </div>

        <div className="space-y-4 rounded-xl border border-[#d4dce4] bg-white p-5">
          <div>
            <h2 className="text-lg font-semibold text-[#1c4966]">Upcoming lesson slots</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Preview of the next generated bookable slots.
            </p>
          </div>

          {groupedPreviewSlots.length === 0 ? (
            <p className="text-sm text-muted-foreground">No bookable slots have been generated yet.</p>
          ) : (
            <div className="space-y-3">
              {groupedPreviewSlots.map(([date, slots]) => (
                <div key={date} className="rounded-md border border-[#d4dce4] bg-[#f8fafc] p-3">
                  <p className="text-sm font-semibold text-[#1c4966]">{date}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{slots.join(", ")}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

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

      <section className="grid gap-6 xl:grid-cols-2">
        <div className="space-y-5 rounded-xl border border-[#d4dce4] bg-white p-5">
          <div>
            <h2 className="text-lg font-semibold text-[#1c4966]">Recurring weekly availability</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Use weekly rules for the hours you usually teach.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="availability-rule-weekday">Day</Label>
              <select
                id="availability-rule-weekday"
                value={ruleForm.weekday}
                onChange={(event) => setRuleForm((current) => ({ ...current, weekday: event.target.value }))}
                disabled={isPending}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                {WEEKDAY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="availability-rule-start">Start</Label>
                <Input
                  id="availability-rule-start"
                  type="time"
                  value={ruleForm.startTimeLocal}
                  onChange={(event) => setRuleForm((current) => ({ ...current, startTimeLocal: event.target.value }))}
                  disabled={isPending}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="availability-rule-end">End</Label>
                <Input
                  id="availability-rule-end"
                  type="time"
                  value={ruleForm.endTimeLocal}
                  onChange={(event) => setRuleForm((current) => ({ ...current, endTimeLocal: event.target.value }))}
                  disabled={isPending}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="availability-rule-start-date">Effective start date</Label>
              <Input
                id="availability-rule-start-date"
                type="date"
                value={ruleForm.effectiveStartDate}
                onChange={(event) => setRuleForm((current) => ({ ...current, effectiveStartDate: event.target.value }))}
                disabled={isPending}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="availability-rule-end-date">Effective end date</Label>
              <Input
                id="availability-rule-end-date"
                type="date"
                value={ruleForm.effectiveEndDate}
                onChange={(event) => setRuleForm((current) => ({ ...current, effectiveEndDate: event.target.value }))}
                disabled={isPending}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              onClick={() =>
                runMutation(
                  () =>
                    saveTutorAvailabilityRuleForSession({
                      availabilityRuleId: ruleForm.availabilityRuleId,
                      timeZone,
                      slotDurationMinutes: Number.parseInt(slotDurationMinutes, 10),
                      weekday: Number.parseInt(ruleForm.weekday, 10),
                      startTimeLocal: ruleForm.startTimeLocal,
                      endTimeLocal: ruleForm.endTimeLocal,
                      effectiveStartDate: ruleForm.effectiveStartDate,
                      effectiveEndDate: ruleForm.effectiveEndDate,
                      isActive: true
                    }),
                  ruleForm.availabilityRuleId ? "Recurring availability updated." : "Recurring availability added.",
                  () => setRuleForm(buildDefaultRuleForm())
                )
              }
              disabled={isPending}
            >
              {ruleForm.availabilityRuleId ? "Update recurring rule" : "Add recurring rule"}
            </Button>

            {ruleForm.availabilityRuleId ? (
              <Button type="button" variant="outline" onClick={() => setRuleForm(buildDefaultRuleForm())} disabled={isPending}>
                Cancel edit
              </Button>
            ) : null}
          </div>

          <div className="space-y-3">
            {data.rules.length === 0 ? (
              <p className="text-sm text-muted-foreground">No recurring rules added yet.</p>
            ) : (
              data.rules.map((rule) => (
                <div key={rule.availabilityRuleId} className="rounded-md border border-[#d4dce4] bg-[#f8fafc] p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-[#1c4966]">
                        {weekdayLabel(rule.weekday)} - {rule.startTimeLocal} - {rule.endTimeLocal}
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {describeDateRange(rule.effectiveStartDate, rule.effectiveEndDate)}
                      </p>
                    </div>

                    <div className="flex gap-2">
                      <Button type="button" size="sm" variant="outline" onClick={() => setRuleForEdit(rule)} disabled={isPending}>
                        Edit
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          runMutation(
                            () => deleteTutorAvailabilityRuleForSession({ id: rule.availabilityRuleId }),
                            "Recurring availability removed."
                          )
                        }
                        disabled={isPending}
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="space-y-5 rounded-xl border border-[#d4dce4] bg-white p-5">
          <div>
            <h2 className="text-lg font-semibold text-[#1c4966]">One-off availability blocks</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Add extra availability for a specific date.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="availability-block-date">Date</Label>
              <Input
                id="availability-block-date"
                type="date"
                value={blockForm.localDate}
                onChange={(event) => setBlockForm((current) => ({ ...current, localDate: event.target.value }))}
                disabled={isPending}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="availability-block-start">Start</Label>
              <Input
                id="availability-block-start"
                type="time"
                value={blockForm.startTimeLocal}
                onChange={(event) => setBlockForm((current) => ({ ...current, startTimeLocal: event.target.value }))}
                disabled={isPending}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="availability-block-end">End</Label>
              <Input
                id="availability-block-end"
                type="time"
                value={blockForm.endTimeLocal}
                onChange={(event) => setBlockForm((current) => ({ ...current, endTimeLocal: event.target.value }))}
                disabled={isPending}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              onClick={() =>
                runMutation(
                  () =>
                    saveTutorAvailabilityBlockForSession({
                      availabilityBlockId: blockForm.availabilityBlockId,
                      timeZone,
                      slotDurationMinutes: Number.parseInt(slotDurationMinutes, 10),
                      localDate: blockForm.localDate,
                      startTimeLocal: blockForm.startTimeLocal,
                      endTimeLocal: blockForm.endTimeLocal
                    }),
                  blockForm.availabilityBlockId ? "One-off availability updated." : "One-off availability added.",
                  () => setBlockForm(buildDefaultBlockForm())
                )
              }
              disabled={isPending}
            >
              {blockForm.availabilityBlockId ? "Update one-off block" : "Add one-off block"}
            </Button>

            {blockForm.availabilityBlockId ? (
              <Button type="button" variant="outline" onClick={() => setBlockForm(buildDefaultBlockForm())} disabled={isPending}>
                Cancel edit
              </Button>
            ) : null}
          </div>

          <div className="space-y-3">
            {data.blocks.length === 0 ? (
              <p className="text-sm text-muted-foreground">No one-off availability blocks added yet.</p>
            ) : (
              data.blocks.map((block) => (
                <div key={block.availabilityBlockId} className="rounded-md border border-[#d4dce4] bg-[#f8fafc] p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <p className="text-sm font-semibold text-[#1c4966]">
                      {block.localDate} - {block.localStartTime} - {block.localEndTime}
                    </p>

                    <div className="flex gap-2">
                      <Button type="button" size="sm" variant="outline" onClick={() => setBlockForEdit(block)} disabled={isPending}>
                        Edit
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          runMutation(
                            () => deleteTutorAvailabilityBlockForSession({ id: block.availabilityBlockId }),
                            "One-off availability removed."
                          )
                        }
                        disabled={isPending}
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      <section className="space-y-5 rounded-xl border border-[#d4dce4] bg-white p-5">
        <div>
          <h2 className="text-lg font-semibold text-[#1c4966]">Blocked periods</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Remove availability for holidays, appointments, and breaks.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="availability-override-date">Date</Label>
            <Input
              id="availability-override-date"
              type="date"
              value={overrideForm.localDate}
              onChange={(event) => setOverrideForm((current) => ({ ...current, localDate: event.target.value }))}
              disabled={isPending}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="availability-override-start">Start</Label>
            <Input
              id="availability-override-start"
              type="time"
              value={overrideForm.startTimeLocal}
              onChange={(event) => setOverrideForm((current) => ({ ...current, startTimeLocal: event.target.value }))}
              disabled={isPending}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="availability-override-end">End</Label>
            <Input
              id="availability-override-end"
              type="time"
              value={overrideForm.endTimeLocal}
              onChange={(event) => setOverrideForm((current) => ({ ...current, endTimeLocal: event.target.value }))}
              disabled={isPending}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="availability-override-note">Note</Label>
          <Textarea
            id="availability-override-note"
            value={overrideForm.note}
            onChange={(event) => setOverrideForm((current) => ({ ...current, note: event.target.value }))}
            placeholder="Optional reason for this blocked period"
            disabled={isPending}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            onClick={() =>
              runMutation(
                () =>
                  saveTutorAvailabilityOverrideForSession({
                    availabilityOverrideId: overrideForm.availabilityOverrideId,
                    timeZone,
                    slotDurationMinutes: Number.parseInt(slotDurationMinutes, 10),
                    localDate: overrideForm.localDate,
                    startTimeLocal: overrideForm.startTimeLocal,
                    endTimeLocal: overrideForm.endTimeLocal,
                    note: overrideForm.note
                  }),
                overrideForm.availabilityOverrideId ? "Blocked period updated." : "Blocked period added.",
                () => setOverrideForm(buildDefaultOverrideForm())
              )
            }
            disabled={isPending}
          >
            {overrideForm.availabilityOverrideId ? "Update blocked period" : "Add blocked period"}
          </Button>

          {overrideForm.availabilityOverrideId ? (
            <Button type="button" variant="outline" onClick={() => setOverrideForm(buildDefaultOverrideForm())} disabled={isPending}>
              Cancel edit
            </Button>
          ) : null}
        </div>

        <div className="space-y-3">
          {data.overrides.length === 0 ? (
            <p className="text-sm text-muted-foreground">No blocked periods added yet.</p>
          ) : (
            data.overrides.map((override) => (
              <div key={override.availabilityOverrideId} className="rounded-md border border-[#d4dce4] bg-[#f8fafc] p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#1c4966]">
                      {override.localDate} - {override.localStartTime} - {override.localEndTime}
                    </p>
                    {override.note ? (
                      <p className="mt-1 text-sm text-muted-foreground">{override.note}</p>
                    ) : null}
                  </div>

                  <div className="flex gap-2">
                    <Button type="button" size="sm" variant="outline" onClick={() => setOverrideForEdit(override)} disabled={isPending}>
                      Edit
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        runMutation(
                          () => deleteTutorAvailabilityOverrideForSession({ id: override.availabilityOverrideId }),
                          "Blocked period removed."
                        )
                      }
                      disabled={isPending}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
