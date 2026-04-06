"use client";

import { useState, useTransition } from "react";

import { PaymentCardIcon } from "@/components/member/business/payment-card-icon";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { createCustomerCheckoutSessionForSession } from "@/lib/business/actions";
import type { CustomerPaymentsPageData } from "@/lib/business/service";

type CustomerPaymentsClientProps = {
  data: CustomerPaymentsPageData;
  initialMessage?: { tone: "success" | "error" | "default"; message: string } | null;
};

export function CustomerPaymentsClient({
  data,
  initialMessage
}: CustomerPaymentsClientProps) {
  const [isPending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(
    initialMessage?.tone === "error" ? initialMessage.message : null
  );
  const [successMessage, setSuccessMessage] = useState<string | null>(
    initialMessage?.tone === "success" ? initialMessage.message : null
  );
  const [infoMessage, setInfoMessage] = useState<string | null>(
    initialMessage?.tone === "default" ? initialMessage.message : null
  );

  function payNow(productKey: string) {
    setErrorMessage(null);
    setSuccessMessage(null);
    setInfoMessage(null);

    startTransition(() => {
      void (async () => {
        const result = await createCustomerCheckoutSessionForSession(productKey);
        if (!result.ok) {
          setErrorMessage(result.message);
          return;
        }

        window.location.assign(result.url);
      })();
    });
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

      {infoMessage ? (
        <Alert>
          <AlertDescription>{infoMessage}</AlertDescription>
        </Alert>
      ) : null}

      {data.relatedTutorCount === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#d4dce4] bg-white p-6 text-sm text-muted-foreground">
          You do not have any confirmed tutor bookings with online payment cards yet.
        </div>
      ) : (
        <div className="space-y-6">
          {data.tutors.map((tutor) => {
            const groups = new Map<string, typeof tutor.cards>();

            for (const card of tutor.cards) {
              const groupLabel =
                card.subjectSummaryLabel ??
                (card.kind === "miscellaneous" ? "Miscellaneous" : "Lesson Payments");
              const current = groups.get(groupLabel) ?? [];
              current.push(card);
              groups.set(groupLabel, current);
            }

            const groupedCards = Array.from(groups.entries()).sort((left, right) => {
              if (left[0] === "Miscellaneous") {
                return 1;
              }

              if (right[0] === "Miscellaneous") {
                return -1;
              }

              return left[0].localeCompare(right[0]);
            });

            return (
              <section
                key={tutor.tutorUserId}
                className="rounded-3xl border border-[#d4dce4] bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <h2 className="text-2xl font-semibold text-[#1c4966]">{tutor.tutorName}</h2>
                    <p className="text-sm text-muted-foreground">{tutor.providerStatusLabel}</p>
                  </div>
                  <Badge variant={tutor.providerReady ? "secondary" : "warning"}>
                    {tutor.providerReady ? "Payments ready" : "Setup incomplete"}
                  </Badge>
                </div>

                {tutor.cards.length === 0 ? (
                  <p className="mt-5 text-sm text-muted-foreground">
                    This tutor has not shared any online payment cards for your lessons yet.
                  </p>
                ) : (
                  <div className="mt-6 space-y-6">
                    {groupedCards.map(([groupLabel, cards]) => (
                      <div key={`${tutor.tutorUserId}-${groupLabel}`} className="space-y-3">
                        <div className="flex items-center justify-between gap-3">
                          <h3 className="text-lg font-semibold text-[#1c4966]">{groupLabel}</h3>
                          <Badge variant="secondary">{cards.length} option{cards.length === 1 ? "" : "s"}</Badge>
                        </div>

                        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                          {cards.map((card) => (
                            <article
                              key={card.productKey}
                              className="flex min-h-[320px] flex-col rounded-3xl border border-[#d4dce4] bg-[#f8fafc] p-5"
                            >
                              <div className="flex items-start justify-between gap-3">
                                <PaymentCardIcon kind={card.kind} />
                                {card.purchaseStatusLabel ? (
                                  <Badge variant="secondary">{card.purchaseStatusLabel}</Badge>
                                ) : null}
                              </div>

                              <div className="mt-5 space-y-2">
                                <h4 className="text-xl font-semibold text-[#1c4966]">{card.title}</h4>
                                <p className="text-sm text-muted-foreground">{card.productTypeLabel}</p>
                              </div>

                              <p className="mt-4 text-2xl font-semibold text-[#1c4966]">{card.priceLabel}</p>

                              <div className="mt-4 space-y-2 text-sm text-[#1c4966]">
                                {card.levelLabel ? <p>Levels: {card.levelLabel}</p> : null}
                                {card.deliveryMode && card.kind === "lesson" ? <p>Delivery: {card.deliveryModeLabel}</p> : null}
                                {card.kind === "lesson" ? <p>{card.lessonCreditCount} lesson(s)</p> : null}
                              </div>

                              {card.description ? (
                                <p className="mt-4 text-sm leading-6 text-muted-foreground">{card.description}</p>
                              ) : null}

                              <div className="mt-auto pt-5">
                                <Button
                                  type="button"
                                  className="w-full"
                                  onClick={() => payNow(card.productKey)}
                                  disabled={isPending || !card.canPayNow}
                                >
                                  Pay
                                </Button>
                                {!card.canPayNow && card.payDisabledReason ? (
                                  <p className="mt-3 text-xs leading-5 text-muted-foreground">
                                    {card.payDisabledReason}
                                  </p>
                                ) : null}
                              </div>
                            </article>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
