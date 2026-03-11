"use client";

import { useState, useTransition } from "react";

import { SLOT_DURATION_OPTIONS } from "@/lib/member/availability-models";
import { createBlockBookingRequestForSession } from "@/lib/member/public-tutor-actions";
import type { UserSubject } from "@/lib/member/subject-shared";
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
  const [lessonsRequested, setLessonsRequested] = useState("6");
  const [lessonDurationMinutes, setLessonDurationMinutes] = useState("60");
  const [preferredStartDate, setPreferredStartDate] = useState("");
  const [note, setNote] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const selectedGroup =
    subjectId === "none"
      ? null
      : subjectGroups.find((group) => String(group.subjectId) === subjectId) ?? null;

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
          note
        });

        if (!result.ok) {
          setErrorMessage(result.message);
          return;
        }

        setSuccessMessage(result.message);
        setSubLevelId("none");
        setPreferredStartDate("");
        setNote("");
      })();
    });
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4">
        <h2 className="text-lg font-semibold text-[#1c4966]">Request a block booking</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Tell {preferredName} what subject support you need and how many lessons you want to arrange.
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
          <Label htmlFor="block-lessons-requested">Number of lessons</Label>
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

        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="block-start-date">Preferred start date</Label>
          <Input
            id="block-start-date"
            type="date"
            value={preferredStartDate}
            onChange={(event) => setPreferredStartDate(event.target.value)}
            disabled={isPending}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="block-booking-note">Message for the tutor</Label>
        <Textarea
          id="block-booking-note"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Describe the student, preferred schedule, goals, and any topics that need extra attention."
          rows={7}
          disabled={isPending}
        />
      </div>

      <Button type="button" onClick={onSubmit} disabled={isPending}>
        {isPending ? "Sending..." : "Send block booking request"}
      </Button>
    </div>
  );
}
