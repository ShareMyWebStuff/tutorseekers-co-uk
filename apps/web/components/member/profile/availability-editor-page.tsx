"use client";

import { useState, useTransition } from "react";
import { Plus, Trash2 } from "lucide-react";

import {
  deleteTutorAvailabilityBlockForSession,
  deleteTutorAvailabilityRuleForSession,
  saveTutorAvailabilityBlockForSession,
  saveTutorAvailabilityRuleForSession
} from "@/lib/member/availability-actions";
import type {
  TutorAvailabilityBookingMode,
  TutorAvailabilityEditorData,
  TutorAvailabilityRecurrenceType,
  TutorAvailabilityRule
} from "@/lib/member/availability-models";
import {
  AVAILABILITY_BOOKING_MODE_OPTIONS,
  AVAILABILITY_RECURRENCE_OPTIONS,
  WEEKDAY_OPTIONS
} from "@/lib/member/availability-models";
import {
  formatRuleDateRange,
  formatRuleSchedule
} from "@/lib/member/availability-rules";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type AvailabilityEditorPageProps = {
  initialData: TutorAvailabilityEditorData;
};

type RuleFormState = {
  availabilityRuleId?: number;
  recurrenceType: TutorAvailabilityRecurrenceType;
  weekdays: number[];
  startTimeLocal: string;
  endTimeLocal: string;
  effectiveStartDate: string;
  effectiveEndDate: string;
  noEndDate: boolean;
  bookingMode: TutorAvailabilityBookingMode;
};

type BlockFormState = {
  localDate: string;
  startTimeLocal: string;
  endTimeLocal: string;
};

const RULE_EDITOR_RECURRENCE_OPTIONS = AVAILABILITY_RECURRENCE_OPTIONS.filter(
  (option) => option.value !== "yearly"
);

function getTodayDateOnly(): string {
  return new Date().toISOString().slice(0, 10);
}

function buildDefaultRuleForm(): RuleFormState {
  return {
    recurrenceType: "weekly",
    weekdays: [1],
    startTimeLocal: "09:00",
    endTimeLocal: "10:00",
    effectiveStartDate: getTodayDateOnly(),
    effectiveEndDate: "",
    noEndDate: true,
    bookingMode: "direct"
  };
}

function buildRuleFormFromRule(rule: TutorAvailabilityRule): RuleFormState {
  return {
    availabilityRuleId: rule.availabilityRuleId,
    recurrenceType: rule.recurrenceType,
    weekdays: rule.weekdays,
    startTimeLocal: rule.startTimeLocal,
    endTimeLocal: rule.endTimeLocal,
    effectiveStartDate: rule.effectiveStartDate,
    effectiveEndDate: rule.effectiveEndDate ?? "",
    noEndDate: rule.effectiveEndDate === null,
    bookingMode: rule.bookingMode
  };
}

function buildDefaultBlockForm(): BlockFormState {
  return {
    localDate: getTodayDateOnly(),
    startTimeLocal: "09:00",
    endTimeLocal: "12:00"
  };
}

function getBookingModeBadge(mode: TutorAvailabilityBookingMode) {
  return mode === "direct" ? (
    <Badge variant="success">Direct requests</Badge>
  ) : (
    <Badge variant="warning">Message first</Badge>
  );
}

function getRuleHeading(rule: TutorAvailabilityRule, index: number): string {
  return `Rule ${String(index + 1).padStart(2, "0")}`;
}

export function AvailabilityEditorPage({ initialData }: AvailabilityEditorPageProps) {
  const [data, setData] = useState(initialData);
  const [ruleForm, setRuleForm] = useState<RuleFormState>(buildDefaultRuleForm());
  const [blockForm, setBlockForm] = useState<BlockFormState>(buildDefaultBlockForm());
  const [isRuleDialogOpen, setIsRuleDialogOpen] = useState(false);
  const [ruleToDelete, setRuleToDelete] = useState<TutorAvailabilityRule | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const timeZone = data.settings.timeZone;
  const slotDurationMinutes = String(data.settings.slotDurationMinutes);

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

  function toggleWeekday(weekday: number) {
    setRuleForm((current) => {
      const exists = current.weekdays.includes(weekday);
      return {
        ...current,
        weekdays: exists
          ? current.weekdays.filter((value) => value !== weekday)
          : [...current.weekdays, weekday]
      };
    });
  }

  function openCreateRuleDialog() {
    setRuleForm(buildDefaultRuleForm());
    setIsRuleDialogOpen(true);
  }

  function openEditRuleDialog(rule: TutorAvailabilityRule) {
    setRuleForm(buildRuleFormFromRule(rule));
    setIsRuleDialogOpen(true);
  }

  function saveRule() {
    runMutation(
      () =>
        saveTutorAvailabilityRuleForSession({
          availabilityRuleId: ruleForm.availabilityRuleId,
          timeZone,
          slotDurationMinutes: Number.parseInt(slotDurationMinutes, 10),
          recurrenceType: ruleForm.recurrenceType,
          weekdays: ruleForm.recurrenceType === "weekly" ? ruleForm.weekdays : [],
          startTimeLocal: ruleForm.startTimeLocal,
          endTimeLocal: ruleForm.endTimeLocal,
          effectiveStartDate: ruleForm.effectiveStartDate,
          effectiveEndDate: ruleForm.noEndDate ? "" : ruleForm.effectiveEndDate,
          bookingMode: ruleForm.bookingMode,
          isActive: true
        }),
      ruleForm.availabilityRuleId ? "Availability rule updated." : "Availability rule created.",
      () => {
        setIsRuleDialogOpen(false);
        setRuleForm(buildDefaultRuleForm());
      }
    );
  }

  function confirmDeleteRule() {
    if (!ruleToDelete) {
      return;
    }

    runMutation(
      () => deleteTutorAvailabilityRuleForSession({ id: ruleToDelete.availabilityRuleId }),
      "Availability rule deleted.",
      () => setRuleToDelete(null)
    );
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

      <section className="space-y-5 rounded-3xl border border-[#d4dce4] bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6d8798]">
              Availability Rules
            </p>
            <h2 className="text-2xl font-semibold text-[#1c4966]">Recurring teaching patterns</h2>
            <p className="max-w-2xl text-sm text-muted-foreground">
              Add the regular dates and times you want learners to see, and choose whether they can request directly or must message first.
            </p>
          </div>

          <Button type="button" onClick={openCreateRuleDialog} disabled={isPending}>
            <Plus className="h-4 w-4" />
            Add Rule
          </Button>
        </div>

        {data.rules.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#d4dce4] bg-[#f8fafc] px-6 py-10 text-center">
            <h3 className="text-lg font-semibold text-[#1c4966]">No availability rules yet</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Start by adding a recurring pattern for the dates and times you usually teach.
            </p>
          </div>
        ) : (
          <div className="grid gap-4">
            {data.rules.map((rule, index) => (
              <div
                key={rule.availabilityRuleId}
                className="rounded-3xl border border-[#d4dce4] bg-[linear-gradient(180deg,#ffffff_0%,#f8fbfd_100%)] p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[#6d8798]">
                        {getRuleHeading(rule, index)}
                      </p>
                      {getBookingModeBadge(rule.bookingMode)}
                      {rule.bookedLessonCount > 0 ? (
                        <Badge variant="secondary">
                          {rule.bookedLessonCount} booked lesson{rule.bookedLessonCount === 1 ? "" : "s"}
                        </Badge>
                      ) : null}
                    </div>
                    <p className="text-base font-semibold text-[#1c4966]">{formatRuleDateRange(rule)}</p>
                    <p className="text-sm text-muted-foreground">{formatRuleSchedule(rule)}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => openEditRuleDialog(rule)}
                      disabled={isPending}
                    >
                      Edit
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="border-[#efc2c2] text-[#a63c3c] hover:bg-[#fff5f5]"
                      onClick={() => setRuleToDelete(rule)}
                      disabled={isPending}
                    >
                      <Trash2 className="h-4 w-4" />
                      Delete
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4 rounded-3xl border border-[#d4dce4] bg-white p-6">
        <div>
          <h2 className="text-xl font-semibold text-[#1c4966]">Extra one-off availability</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Publish an additional lesson window on a specific date when you want to open up extra time.
          </p>
        </div>

        <div className="space-y-4 rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4">
          <div className="grid gap-3 md:grid-cols-3">
            <Input
              type="date"
              value={blockForm.localDate}
              onChange={(event) =>
                setBlockForm((current) => ({ ...current, localDate: event.target.value }))
              }
            />
            <Input
              type="time"
              value={blockForm.startTimeLocal}
              onChange={(event) =>
                setBlockForm((current) => ({ ...current, startTimeLocal: event.target.value }))
              }
            />
            <Input
              type="time"
              value={blockForm.endTimeLocal}
              onChange={(event) =>
                setBlockForm((current) => ({ ...current, endTimeLocal: event.target.value }))
              }
            />
          </div>
          <Button
            type="button"
            onClick={() =>
              runMutation(
                () =>
                  saveTutorAvailabilityBlockForSession({
                    timeZone,
                    slotDurationMinutes: Number.parseInt(slotDurationMinutes, 10),
                    localDate: blockForm.localDate,
                    startTimeLocal: blockForm.startTimeLocal,
                    endTimeLocal: blockForm.endTimeLocal
                  }),
                "Extra availability added.",
                () => setBlockForm(buildDefaultBlockForm())
              )
            }
            disabled={isPending}
          >
            Add one-off availability
          </Button>
          <div className="space-y-2">
            {data.blocks.length === 0 ? (
              <p className="text-sm text-muted-foreground">No one-off additions yet.</p>
            ) : (
              data.blocks.map((block) => (
                <div
                  key={block.availabilityBlockId}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#d4dce4] bg-white px-4 py-3"
                >
                  <p className="text-sm text-[#1c4966]">
                    {block.localDate} / {block.localStartTime} - {block.localEndTime}
                  </p>
                  <Button
                    type="button"
                    variant="ghost"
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
              ))
            )}
          </div>
        </div>
      </section>

      <Dialog open={isRuleDialogOpen} onOpenChange={setIsRuleDialogOpen}>
        <DialogContent className="max-w-3xl border-[#d4dce4] bg-white">
          <DialogHeader>
            <DialogTitle className="text-[#1c4966]">
              {ruleForm.availabilityRuleId ? "Edit availability rule" : "Create availability rule"}
            </DialogTitle>
            <DialogDescription>
              Set the date range, time range, recurrence pattern, and whether learners can request directly or must message first.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-[1fr_1fr_auto]">
              <div className="space-y-2">
                <Label>Start date</Label>
                <Input type="date" value={ruleForm.effectiveStartDate} onChange={(event) => setRuleForm((current) => ({ ...current, effectiveStartDate: event.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label>End date</Label>
                <Input type="date" value={ruleForm.effectiveEndDate} onChange={(event) => setRuleForm((current) => ({ ...current, effectiveEndDate: event.target.value, noEndDate: false }))} disabled={ruleForm.noEndDate} />
              </div>
              <label className="flex items-end gap-2 pb-2 text-sm text-muted-foreground">
                <input type="checkbox" checked={ruleForm.noEndDate} onChange={(event) => setRuleForm((current) => ({ ...current, noEndDate: event.target.checked, effectiveEndDate: event.target.checked ? "" : current.effectiveEndDate }))} />
                No end date
              </label>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Start time</Label>
                <Input type="time" value={ruleForm.startTimeLocal} onChange={(event) => setRuleForm((current) => ({ ...current, startTimeLocal: event.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label>End time</Label>
                <Input type="time" value={ruleForm.endTimeLocal} onChange={(event) => setRuleForm((current) => ({ ...current, endTimeLocal: event.target.value }))} />
              </div>
            </div>

            <div className="space-y-3">
              <Label>Recurrence pattern</Label>
              <div className="grid gap-2 sm:grid-cols-4">
                {RULE_EDITOR_RECURRENCE_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={cn(
                      "rounded-2xl border px-3 py-3 text-sm font-medium transition-colors",
                      ruleForm.recurrenceType === option.value
                        ? "border-[#1c4966] bg-[#eef4fa] text-[#1c4966]"
                        : "border-[#d4dce4] bg-white text-muted-foreground hover:bg-[#f8fafc]"
                    )}
                    onClick={() => setRuleForm((current) => ({ ...current, recurrenceType: option.value }))}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            {ruleForm.recurrenceType === "weekly" ? (
              <div className="space-y-3">
                <Label>Weekdays</Label>
                <div className="flex flex-wrap gap-2">
                  {WEEKDAY_OPTIONS.map((weekday) => {
                    const selected = ruleForm.weekdays.includes(weekday.value);
                    return (
                      <button
                        key={weekday.value}
                        type="button"
                        onClick={() => toggleWeekday(weekday.value)}
                        className={cn(
                          "rounded-full border px-4 py-2 text-sm font-medium transition-colors",
                          selected
                            ? "border-[#1c4966] bg-[#1c4966] text-white"
                            : "border-[#d4dce4] bg-white text-[#1c4966] hover:bg-[#f8fafc]"
                        )}
                      >
                        {weekday.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            <div className="space-y-3">
              <Label>How learners can contact you for this rule</Label>
              <div className="grid gap-3 md:grid-cols-2">
                {AVAILABILITY_BOOKING_MODE_OPTIONS.map((option) => {
                  const selected = ruleForm.bookingMode === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setRuleForm((current) => ({ ...current, bookingMode: option.value }))}
                      className={cn(
                        "rounded-3xl border p-4 text-left transition-colors",
                        selected
                          ? "border-[#1c4966] bg-[#eef4fa]"
                          : "border-[#d4dce4] bg-white hover:bg-[#f8fafc]"
                      )}
                    >
                      <p className="font-semibold text-[#1c4966]">{option.label}</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {option.value === "direct"
                          ? "Show bookable lesson times for this rule."
                          : "Show the time as message-only availability."}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <DialogFooter className="sm:justify-between">
            <Button type="button" variant="outline" onClick={() => setIsRuleDialogOpen(false)} disabled={isPending}>
              Back
            </Button>
            <Button type="button" onClick={saveRule} disabled={isPending}>
              {ruleForm.availabilityRuleId ? "Save Rule" : "Create Rule"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={ruleToDelete !== null} onOpenChange={(open) => (!open ? setRuleToDelete(null) : null)}>
        <DialogContent className="max-w-lg border-[#d4dce4] bg-white">
          <DialogHeader>
            <DialogTitle className="text-[#1c4966]">Delete availability rule</DialogTitle>
            <DialogDescription>
              {ruleToDelete?.bookedLessonCount
                ? `This rule has ${ruleToDelete.bookedLessonCount} booked lesson${ruleToDelete.bookedLessonCount === 1 ? "" : "s"} linked to it. Deleting the rule will not delete those bookings. Do you still want to delete it?`
                : "Do you want to delete this availability rule?"}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setRuleToDelete(null)} disabled={isPending}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" onClick={confirmDeleteRule} disabled={isPending}>
              Delete rule
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
