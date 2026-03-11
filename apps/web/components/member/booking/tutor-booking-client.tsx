"use client";

import { useMemo, useState, useTransition } from "react";

import { bookTutorLessonForSession } from "@/lib/member/availability-actions";
import type { TutorBookingPageData } from "@/lib/member/availability-models";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type TutorBookingClientProps = {
  tutorUserId: number;
  initialData: TutorBookingPageData;
};

export function TutorBookingClient({
  tutorUserId,
  initialData
}: TutorBookingClientProps) {
  const [slots, setSlots] = useState(initialData.slots);
  const [note, setNote] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [submittingSlotId, setSubmittingSlotId] = useState<number | null>(null);
  const [isPending, startTransition] = useTransition();

  const groupedSlots = useMemo(() => {
    const grouped = new Map<string, typeof slots>();

    for (const slot of slots) {
      const existing = grouped.get(slot.localDate) ?? [];
      existing.push(slot);
      grouped.set(slot.localDate, existing);
    }

    return [...grouped.entries()];
  }, [slots]);

  function onBook(availabilitySlotId: number) {
    setErrorMessage(null);
    setSuccessMessage(null);
    setSubmittingSlotId(availabilitySlotId);

    startTransition(() => {
      void (async () => {
        const result = await bookTutorLessonForSession(tutorUserId, {
          availabilitySlotId,
          note
        });

        setSubmittingSlotId(null);

        if (!result.ok) {
          setErrorMessage(result.message);
          return;
        }

        setSlots((current) =>
          current.filter((slot) => slot.availabilitySlotId !== availabilitySlotId)
        );
        setNote("");
        setSuccessMessage("Lesson request created. That slot is now reserved.");
      })();
    });
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#d4dce4] bg-[#f8fafc] p-5">
        <h2 className="text-lg font-semibold text-[#1c4966]">Request a lesson</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Choose a free slot below. The slot is reserved immediately to prevent double-booking.
        </p>

        <div className="mt-4 space-y-2">
          <Label htmlFor="lesson-booking-note">Booking note</Label>
          <Textarea
            id="lesson-booking-note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Optional note for the tutor"
            disabled={isPending}
          />
        </div>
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

      {groupedSlots.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[#d4dce4] p-6 text-sm text-muted-foreground">
          No bookable availability is currently open for this tutor.
        </p>
      ) : (
        <div className="space-y-4">
          {groupedSlots.map(([date, dateSlots]) => (
            <div key={date} className="rounded-xl border border-[#d4dce4] bg-white p-5">
              <h3 className="text-base font-semibold text-[#1c4966]">{date}</h3>
              <div className="mt-3 flex flex-wrap gap-3">
                {dateSlots.map((slot) => {
                  const isSubmitting = submittingSlotId === slot.availabilitySlotId;

                  return (
                    <Button
                      key={slot.availabilitySlotId}
                      type="button"
                      variant="outline"
                      disabled={isPending}
                      onClick={() => onBook(slot.availabilitySlotId)}
                    >
                      {isSubmitting
                        ? "Booking..."
                        : `${slot.localStartTime} - ${slot.localEndTime}`}
                    </Button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
