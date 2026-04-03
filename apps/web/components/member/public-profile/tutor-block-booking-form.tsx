"use client";

import { useState, useTransition } from "react";

import { SLOT_DURATION_OPTIONS, WEEKDAY_OPTIONS } from "@/lib/member/availability-models";
import { createBlockBookingRequestForSession } from "@/lib/member/public-tutor-actions";
import type { BookingRequestLessonLocation } from "@/lib/member/booking-request-shared";
import type { UserSubject } from "@/lib/member/subject-shared";
import { cn } from "@/lib/utils";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type TutorBlockBookingFormProps = {
  tutorUserId: number;
  preferredName: string;
  subjects: UserSubject[];
};

type SubjectGroup = {
  subjectId: number;
  subject: string;
  levels: Array<{ subLevelId: number; levelItem: string }>;
};

const LESSON_LOCATION_OPTIONS: Array<{
  value: BookingRequestLessonLocation;
  title: string;
  description: string;
}> = [
  {
    value: "tutorOffice",
    title: "Tutors Office",
    description: "The lessons will take place at the tutor's office."
  },
  {
    value: "studentHome",
    title: "Students Home",
    description: "The tutor will travel to the student's home for the lessons."
  },
  {
    value: "online",
    title: "Online",
    description: "The lessons will be held online."
  }
];

function getTodayDateOnly(): string {
  return new Date().toISOString().slice(0, 10);
}

function groupSubjects(subjects: UserSubject[]): SubjectGroup[] {
  const grouped = new Map<number, SubjectGroup>();

  for (const row of subjects) {
    const existing = grouped.get(row.subjectId);
    if (existing) {
      if (!existing.levels.some((level) => level.subLevelId === row.subLevelId)) {
        existing.levels.push({ subLevelId: row.subLevelId, levelItem: row.levelItem });
      }
      continue;
    }

    grouped.set(row.subjectId, {
      subjectId: row.subjectId,
      subject: row.subject,
      levels: [{ subLevelId: row.subLevelId, levelItem: row.levelItem }]
    });
  }

  return Array.from(grouped.values()).sort((left, right) => left.subject.localeCompare(right.subject));
}

export function TutorBlockBookingForm({
  tutorUserId,
  preferredName,
  subjects
}: TutorBlockBookingFormProps) {
  const subjectGroups = groupSubjects(subjects);
  const [subjectId, setSubjectId] = useState<string>("none");
  const [subLevelId, setSubLevelId] = useState<string>("none");
  const [lessonsRequested, setLessonsRequested] = useState("12");
  const [lessonDurationMinutes, setLessonDurationMinutes] = useState("60");
  const [preferredStartDate, setPreferredStartDate] = useState(getTodayDateOnly());
  const [preferredEndDate, setPreferredEndDate] = useState("");
  const [noEndDate, setNoEndDate] = useState(false);
  const [weekdays, setWeekdays] = useState<number[]>([1]);
  const [preferredStartTimeLocal, setPreferredStartTimeLocal] = useState("17:00");
  const [preferredEndTimeLocal, setPreferredEndTimeLocal] = useState("18:00");
  const [lessonLocation, setLessonLocation] = useState<BookingRequestLessonLocation | null>(null);
  const [note, setNote] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const selectedGroup =
    subjectId === "none"
      ? null
      : subjectGroups.find((group) => String(group.subjectId) === subjectId) ?? null;

  function toggleWeekday(value: number) {
    setWeekdays((current) =>
      current.includes(value)
        ? current.filter((weekday) => weekday !== value)
        : [...current, value]
    );
  }

  function onSubmit() {
    setErrorMessage(null);
    setSuccessMessage(null);

    startTransition(() => {
      void (async () => {
        const result = await createBlockBookingRequestForSession(tutorUserId, {
          subjectId: subjectId === "none" ? null : subjectId,
          subLevelId: subLevelId === "none" ? null : subLevelId,
          lessonsRequested,
          lessonDurationMinutes,
          preferredStartDate,
          preferredEndDate,
          noEndDate,
          weekdays,
          preferredStartTimeLocal,
          preferredEndTimeLocal,
          lessonLocation,
          note
        });

        if (!result.ok) {
          setErrorMessage(result.message);
          return;
        }

        setSuccessMessage(result.message);
        setSubLevelId("none");
        setPreferredEndDate("");
        setNoEndDate(false);
        setWeekdays([1]);
        setPreferredStartTimeLocal("17:00");
        setPreferredEndTimeLocal("18:00");
        setLessonLocation(null);
        setNote("");
      })();
    });
  }

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-[#d4dce4] bg-[linear-gradient(180deg,#f7fbff_0%,#ffffff_100%)] p-5">
        <h2 className="text-lg font-semibold text-[#1c4966]">Request a lesson series</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Tell {preferredName} what subject help you need and propose a regular weekly pattern.
        </p>
      </div>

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

      <div className="grid gap-5 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <div className="space-y-4 rounded-3xl border border-[#d4dce4] bg-white p-5">
          <div>
            <h3 className="font-semibold text-[#1c4966]">Lesson details</h3>
            <p className="text-sm text-muted-foreground">
              Match the subject and level with the tutor profile where possible.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Subject</Label>
              <Select
                value={subjectId}
                onValueChange={(value) => {
                  setSubjectId(value);
                  setSubLevelId("none");
                }}
                disabled={isPending}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Optional" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Any published subject</SelectItem>
                  {subjectGroups.map((group) => (
                    <SelectItem key={group.subjectId} value={String(group.subjectId)}>
                      {group.subject}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Level</Label>
              <Select
                value={subLevelId}
                onValueChange={setSubLevelId}
                disabled={isPending || !selectedGroup}
              >
                <SelectTrigger>
                  <SelectValue placeholder={selectedGroup ? "Optional" : "Select subject first"} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Any level</SelectItem>
                  {selectedGroup?.levels.map((level) => (
                    <SelectItem key={level.subLevelId} value={String(level.subLevelId)}>
                      {level.levelItem}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="block-lessons-requested">Approximate number of lessons</Label>
              <Input
                id="block-lessons-requested"
                inputMode="numeric"
                value={lessonsRequested}
                onChange={(event) => setLessonsRequested(event.target.value)}
                disabled={isPending}
              />
            </div>

            <div className="space-y-2">
              <Label>Lesson duration</Label>
              <Select
                value={lessonDurationMinutes}
                onValueChange={setLessonDurationMinutes}
                disabled={isPending}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SLOT_DURATION_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={String(option.value)}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <div className="space-y-4 rounded-3xl border border-[#d4dce4] bg-white p-5">
          <div>
            <h3 className="font-semibold text-[#1c4966]">Preferred weekly schedule</h3>
            <p className="text-sm text-muted-foreground">
              Choose the days, date range, and time window you want to request.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-[1fr_1fr_auto]">
            <div className="space-y-2">
              <Label htmlFor="block-start-date">Start date</Label>
              <Input
                id="block-start-date"
                type="date"
                value={preferredStartDate}
                onChange={(event) => setPreferredStartDate(event.target.value)}
                disabled={isPending}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="block-end-date">End date</Label>
              <Input
                id="block-end-date"
                type="date"
                value={preferredEndDate}
                onChange={(event) => setPreferredEndDate(event.target.value)}
                disabled={isPending || noEndDate}
              />
            </div>

            <label className="flex items-end gap-2 pb-2 text-sm text-muted-foreground">
              <input
                type="checkbox"
                checked={noEndDate}
                onChange={(event) => {
                  setNoEndDate(event.target.checked);
                  if (event.target.checked) {
                    setPreferredEndDate("");
                  }
                }}
                disabled={isPending}
              />
              No end date
            </label>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="block-start-time">Preferred start time</Label>
              <Input
                id="block-start-time"
                type="time"
                value={preferredStartTimeLocal}
                onChange={(event) => setPreferredStartTimeLocal(event.target.value)}
                disabled={isPending}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="block-end-time">Preferred end time</Label>
              <Input
                id="block-end-time"
                type="time"
                value={preferredEndTimeLocal}
                onChange={(event) => setPreferredEndTimeLocal(event.target.value)}
                disabled={isPending}
              />
            </div>
          </div>

          <div className="space-y-3">
            <Label>Weekdays</Label>
            <div className="flex flex-wrap gap-2">
              {WEEKDAY_OPTIONS.map((weekday) => {
                const selected = weekdays.includes(weekday.value);

                return (
                  <button
                    key={weekday.value}
                    type="button"
                    onClick={() => toggleWeekday(weekday.value)}
                    disabled={isPending}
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
        </div>
      </div>

      <div className="space-y-2 rounded-3xl border border-[#d4dce4] bg-white p-5">
        <div className="space-y-3">
          <Label>Where should the lessons be held?</Label>
          <div className="grid gap-3 md:grid-cols-3">
            {LESSON_LOCATION_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setLessonLocation(option.value)}
                disabled={isPending}
                className={cn(
                  "rounded-2xl border px-4 py-4 text-left transition",
                  lessonLocation === option.value
                    ? "border-[#1c4966] bg-[#eef5fb] shadow-sm"
                    : "border-[#d4dce4] bg-white hover:border-[#1c4966] hover:bg-[#f8fafc]"
                )}
              >
                <p className="text-sm font-semibold text-[#1c4966]">{option.title}</p>
                <p className="mt-1 text-sm text-muted-foreground">{option.description}</p>
              </button>
            ))}
          </div>
        </div>

        <Label htmlFor="block-booking-note">Message for the tutor</Label>
        <Textarea
          id="block-booking-note"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Describe the student, goals, weekly schedule, and any topics that need extra attention."
          rows={7}
          disabled={isPending}
        />
      </div>

      <Button type="button" onClick={onSubmit} disabled={isPending}>
        {isPending ? "Sending..." : "Send lesson series request"}
      </Button>
    </div>
  );
}
