"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { PaymentCardIcon } from "@/components/member/business/payment-card-icon";
import { LevelsMultiSelect } from "@/components/member/profile/levels-multi-select";
import { SubjectAutocompleteField } from "@/components/subjects/subject-autocomplete-field";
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
import { Textarea } from "@/components/ui/textarea";
import {
  fetchSubjectLevelsForSession
} from "@/lib/member/subject-actions";
import type { SubjectLevelOption, SubjectOption } from "@/lib/member/subject-shared";
import {
  saveTutorPaymentProductForSession,
  setTutorPaymentProductActiveForSession
} from "@/lib/business/actions";
import type { TutorPaymentsPageData } from "@/lib/business/service";
import type { TutorPaymentDeliveryMode } from "@/lib/business/shared";

type TutorPaymentsClientProps = {
  data: TutorPaymentsPageData;
};

type PaymentDraft = {
  paymentProductId?: number;
  paymentType: "lesson" | "miscellaneous";
  title: string;
  description: string;
  subject: SubjectOption | null;
  selectedLevelIds: number[];
  availableLevels: SubjectLevelOption[];
  deliveryMode: TutorPaymentDeliveryMode | "";
  priceAmount: string;
  lessonCreditCount: string;
  isActive: boolean;
};

function getEmptyDraft(): PaymentDraft {
  return {
    paymentType: "lesson",
    title: "",
    description: "",
    subject: null,
    selectedLevelIds: [],
    availableLevels: [],
    deliveryMode: "either",
    priceAmount: "",
    lessonCreditCount: "1",
    isActive: true
  };
}

function toDraft(card: TutorPaymentsPageData["customCards"][number]): PaymentDraft {
  return {
    paymentProductId: card.paymentProductId ?? undefined,
    paymentType: card.kind,
    title: card.title,
    description: card.description ?? "",
    subject:
      card.subjectId && card.subjectLabel
        ? { subjectId: card.subjectId, subject: card.subjectLabel }
        : null,
    selectedLevelIds: card.levelIds,
    availableLevels: [],
    deliveryMode:
      card.kind === "lesson" && card.deliveryMode
        ? card.deliveryMode
        : card.kind === "lesson"
          ? "either"
          : "",
    priceAmount: String(card.priceAmount),
    lessonCreditCount: card.kind === "lesson" ? String(card.lessonCreditCount) : "0",
    isActive: card.isActive
  };
}

export function TutorPaymentsClient({ data }: TutorPaymentsClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isLoadingLevels, setIsLoadingLevels] = useState(false);
  const [draft, setDraft] = useState<PaymentDraft>(getEmptyDraft());
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const addPaymentRequested = searchParams.get("addPayment") === "1";

  useEffect(() => {
    if (!addPaymentRequested) {
      return;
    }

    setDraft(getEmptyDraft());
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsDialogOpen(true);
  }, [addPaymentRequested]);

  async function loadLevels(subjectId: number, selectedLevelIds: number[] = []) {
    setIsLoadingLevels(true);

    try {
      const result = await fetchSubjectLevelsForSession(subjectId);
      if (!result.ok) {
        setErrorMessage(result.message);
        setDraft((current) => ({
          ...current,
          availableLevels: [],
          selectedLevelIds: []
        }));
        return;
      }

      const validSelectedLevelIds = selectedLevelIds.filter((levelId) =>
        result.levels.some((option) => option.subLevelId === levelId)
      );
      setDraft((current) => ({
        ...current,
        availableLevels: result.levels,
        selectedLevelIds: validSelectedLevelIds
      }));
    } finally {
      setIsLoadingLevels(false);
    }
  }

  function clearAddPaymentQuery() {
    if (!addPaymentRequested) {
      return;
    }

    const nextParams = new URLSearchParams(searchParams.toString());
    nextParams.delete("addPayment");
    const nextUrl = nextParams.toString().length > 0 ? `${pathname}?${nextParams.toString()}` : pathname;
    router.replace(nextUrl, { scroll: false });
  }

  function closeDialog() {
    setIsDialogOpen(false);
    clearAddPaymentQuery();
  }

  function openEditDialog(card: TutorPaymentsPageData["customCards"][number]) {
    const nextDraft = toDraft(card);
    setDraft(nextDraft);
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsDialogOpen(true);

    if (nextDraft.subject) {
      void loadLevels(nextDraft.subject.subjectId, nextDraft.selectedLevelIds);
    }
  }

  function runAction(
    runner: () => Promise<{ ok: boolean; message: string }>,
    onSuccess?: () => void
  ) {
    setErrorMessage(null);
    setSuccessMessage(null);

    startTransition(() => {
      void (async () => {
        const result = await runner();
        if (!result.ok) {
          setErrorMessage(result.message);
          return;
        }

        setSuccessMessage(result.message);
        onSuccess?.();
        router.refresh();
      })();
    });
  }

  function saveDraft() {
    runAction(
      () =>
        saveTutorPaymentProductForSession({
          paymentProductId: draft.paymentProductId,
          paymentType: draft.paymentType,
          title: draft.title,
          description: draft.description,
          subjectId: draft.subject?.subjectId ?? null,
          levelIds: draft.selectedLevelIds,
          deliveryMode: draft.paymentType === "lesson" ? draft.deliveryMode : "notApplicable",
          priceAmount: draft.priceAmount,
          lessonCreditCount: draft.paymentType === "lesson" ? draft.lessonCreditCount : "0",
          isActive: draft.isActive
        }),
      () => {
        closeDialog();
        setDraft(getEmptyDraft());
      }
    );
  }

  return (
    <div className="space-y-6">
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

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="rounded-3xl border border-[#d4dce4] bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Tutor Payments
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-[#1c4966]">Share clear payment choices</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Your single-lesson cards are created automatically from the prices on your subjects
            profile. Use the add button for bundles, one-off charges, or miscellaneous payments.
          </p>
        </div>

        <div className="rounded-3xl border border-[#d4dce4] bg-[#f8fafc] p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Connected Families
          </p>
          <p className="mt-2 text-3xl font-semibold text-[#1c4966]">{data.relatedCustomerCount}</p>
          <p className="mt-2 text-sm text-muted-foreground">
            Parents and students with accepted bookings who can see your payment cards.
          </p>
        </div>
      </div>

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-[#1c4966]">Lesson Cards From Your Subjects</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              These are generated automatically from the lesson prices on your subjects page.
            </p>
          </div>
          <Badge variant="secondary">{data.generatedCards.length} auto-created</Badge>
        </div>

        {data.generatedCards.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#d4dce4] bg-white p-6 text-sm text-muted-foreground">
            Add subjects and prices on your profile to generate lesson payment cards here.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {data.generatedCards.map((card) => (
              <article
                key={card.productKey}
                className="flex min-h-[280px] flex-col rounded-3xl border border-[#d4dce4] bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <PaymentCardIcon kind={card.kind} />
                  <Badge variant="secondary">Auto-created</Badge>
                </div>

                <div className="mt-5 space-y-2">
                  <h3 className="text-xl font-semibold text-[#1c4966]">{card.title}</h3>
                  <p className="text-sm text-muted-foreground">{card.productTypeLabel}</p>
                </div>

                <p className="mt-4 text-2xl font-semibold text-[#1c4966]">{card.priceLabel}</p>

                <div className="mt-4 space-y-2 text-sm text-[#1c4966]">
                  {card.subjectSummaryLabel ? <p>Subjects: {card.subjectSummaryLabel}</p> : null}
                  {card.levelLabel ? <p>Levels: {card.levelLabel}</p> : null}
                  {card.deliveryMode ? <p>Delivery: {card.deliveryModeLabel}</p> : null}
                  <p>{card.lessonCreditCount} lesson included</p>
                </div>

                {card.description ? (
                  <p className="mt-4 text-sm leading-6 text-muted-foreground">{card.description}</p>
                ) : null}
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-[#1c4966]">Additional Payment Cards</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Add bundles or miscellaneous payments for the families you already teach.
            </p>
          </div>
          <Badge variant="secondary">{data.customCards.length} custom</Badge>
        </div>

        {data.customCards.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#d4dce4] bg-white p-6 text-sm text-muted-foreground">
            No custom payment cards have been added yet.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {data.customCards.map((card) => (
              <article
                key={card.productKey}
                className="flex min-h-[320px] flex-col rounded-3xl border border-[#d4dce4] bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <PaymentCardIcon kind={card.kind} />
                  <Badge variant={card.isActive ? "secondary" : "warning"}>
                    {card.isActive ? "Visible" : "Hidden"}
                  </Badge>
                </div>

                <div className="mt-5 space-y-2">
                  <h3 className="text-xl font-semibold text-[#1c4966]">{card.title}</h3>
                  <p className="text-sm text-muted-foreground">{card.productTypeLabel}</p>
                </div>

                <p className="mt-4 text-2xl font-semibold text-[#1c4966]">{card.priceLabel}</p>

                <div className="mt-4 space-y-2 text-sm text-[#1c4966]">
                  {card.subjectSummaryLabel ? <p>Subject: {card.subjectSummaryLabel}</p> : null}
                  {card.levelLabel ? <p>Levels: {card.levelLabel}</p> : null}
                  {card.deliveryMode && card.kind === "lesson" ? <p>Delivery: {card.deliveryModeLabel}</p> : null}
                  {card.kind === "lesson" ? <p>{card.lessonCreditCount} lesson(s)</p> : null}
                </div>

                {card.description ? (
                  <p className="mt-4 text-sm leading-6 text-muted-foreground">{card.description}</p>
                ) : null}

                <div className="mt-auto flex flex-wrap gap-2 pt-5">
                  <Button type="button" variant="outline" onClick={() => openEditDialog(card)} disabled={isPending}>
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isPending}
                    onClick={() =>
                      runAction(() =>
                        setTutorPaymentProductActiveForSession(card.paymentProductId ?? 0, {
                          isActive: !card.isActive
                        })
                      )
                    }
                  >
                    {card.isActive ? "Hide" : "Show"}
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <Dialog
        open={isDialogOpen}
        onOpenChange={(nextOpen) => {
          setIsDialogOpen(nextOpen);
          if (!nextOpen) {
            closeDialog();
          }
        }}
      >
        <DialogContent className="max-w-3xl border-[#d4dce4] bg-white">
          <DialogHeader>
            <DialogTitle className="text-[#1c4966]">
              {draft.paymentProductId ? "Edit Payment Card" : "Add Payment Card"}
            </DialogTitle>
            <DialogDescription>
              Create an extra lesson or miscellaneous payment that connected parents and students
              can purchase online.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="payment-type">Type</Label>
              <select
                id="payment-type"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={draft.paymentType}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    paymentType: event.target.value as PaymentDraft["paymentType"],
                    deliveryMode: event.target.value === "lesson" ? current.deliveryMode || "either" : "",
                    lessonCreditCount: event.target.value === "lesson" ? current.lessonCreditCount || "1" : "0"
                  }))
                }
                disabled={isPending}
              >
                <option value="lesson">Lessons</option>
                <option value="miscellaneous">Miscellaneous</option>
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="payment-price">Price</Label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                  £
                </span>
                <Input
                  id="payment-price"
                  inputMode="decimal"
                  className="pl-7"
                  value={draft.priceAmount}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, priceAmount: event.target.value }))
                  }
                  disabled={isPending}
                />
              </div>
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="payment-title">Title</Label>
              <Input
                id="payment-title"
                value={draft.title}
                onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))}
                disabled={isPending}
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="payment-description">Description</Label>
              <Textarea
                id="payment-description"
                rows={4}
                value={draft.description}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, description: event.target.value }))
                }
                disabled={isPending}
              />
            </div>

            <div className="space-y-2">
              <SubjectAutocompleteField
                label="Subject"
                value={draft.subject}
                disabled={isPending}
                onChange={(value) => {
                  setDraft((current) => ({
                    ...current,
                    subject: value,
                    selectedLevelIds: [],
                    availableLevels: []
                  }));

                  if (value) {
                    void loadLevels(value.subjectId);
                  }
                }}
              />
            </div>

            <div className="space-y-2">
              <Label>Levels</Label>
              <LevelsMultiSelect
                options={draft.availableLevels}
                selectedLevelIds={draft.selectedLevelIds}
                disabled={isPending || !draft.subject}
                loading={isLoadingLevels}
                emptyText={draft.subject ? "No levels found for this subject." : "Choose a subject first."}
                onToggleLevel={(levelId, checked) =>
                  setDraft((current) => ({
                    ...current,
                    selectedLevelIds: checked
                      ? [...current.selectedLevelIds, levelId].sort((left, right) => left - right)
                      : current.selectedLevelIds.filter((item) => item !== levelId)
                  }))
                }
              />
            </div>

            {draft.paymentType === "lesson" ? (
              <>
                <div className="space-y-2">
                  <Label htmlFor="payment-delivery">Delivery</Label>
                  <select
                    id="payment-delivery"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    value={draft.deliveryMode}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        deliveryMode: event.target.value as TutorPaymentDeliveryMode
                      }))
                    }
                    disabled={isPending}
                  >
                    <option value="either">Online or in person</option>
                    <option value="online">Online</option>
                    <option value="inPerson">In person</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="payment-lessons">No of Lessons</Label>
                  <Input
                    id="payment-lessons"
                    inputMode="numeric"
                    value={draft.lessonCreditCount}
                    onChange={(event) =>
                      setDraft((current) => ({ ...current, lessonCreditCount: event.target.value }))
                    }
                    disabled={isPending}
                  />
                </div>
              </>
            ) : null}

          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={closeDialog} disabled={isPending}>
              Cancel
            </Button>
            <Button type="button" onClick={saveDraft} disabled={isPending}>
              Save Payment Card
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
