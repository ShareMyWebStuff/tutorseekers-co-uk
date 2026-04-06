"use client";

import { useMemo, useState, useTransition } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { CurrencyInput } from "@/components/member/profile/currency-input";
import { saveAdminStripeFeesForSession } from "@/lib/business/actions";
import type { AdminStripeFeesPageData } from "@/lib/business/service";

type AdminStripeFeesClientProps = {
  data: AdminStripeFeesPageData;
};

export function AdminStripeFeesClient({ data }: AdminStripeFeesClientProps) {
  const [isPending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const initialValues = useMemo(
    () => ({
      lessonFixedFeeAmount: String(data.items.find((item) => item.scope === "lesson")?.fixedFeeAmount ?? 0),
      lessonMinimumPaymentAmount: String(
        data.items.find((item) => item.scope === "lesson")?.minimumPaymentAmount ?? 0
      ),
      miscellaneousFixedFeeAmount: String(
        data.items.find((item) => item.scope === "miscellaneous")?.fixedFeeAmount ?? 0
      ),
      miscellaneousMinimumPaymentAmount: String(
        data.items.find((item) => item.scope === "miscellaneous")?.minimumPaymentAmount ?? 0
      )
    }),
    [data.items]
  );
  const [values, setValues] = useState(initialValues);

  function submit() {
    setErrorMessage(null);
    setSuccessMessage(null);

    startTransition(() => {
      void (async () => {
        const result = await saveAdminStripeFeesForSession(values);
        if (!result.ok) {
          setErrorMessage(result.message);
          return;
        }

        setSuccessMessage(result.message);
      })();
    });
  }

  return (
    <div className="space-y-5">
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

      <Alert>
        <AlertDescription>
          All Stripe fee amounts on this screen are in GBP ({`\u00A3`}).
        </AlertDescription>
      </Alert>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4">
          <h2 className="text-lg font-semibold text-[#1c4966]">Stripe Fees for Lessons</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Applied to single lesson and lesson-bundle payments when the payment total reaches the
            minimum threshold.
          </p>

          <div className="mt-4 grid gap-4">
            <CurrencyInput
              id="lesson-fixed-fee"
              label="Fixed fee amount (GBP)"
              value={values.lessonFixedFeeAmount}
              onChange={(value) =>
                setValues((current) => ({
                  ...current,
                  lessonFixedFeeAmount: value
                }))
              }
              disabled={isPending}
            />

            <CurrencyInput
              id="lesson-minimum-fee"
              label="Minimum payment amount (GBP)"
              value={values.lessonMinimumPaymentAmount}
              onChange={(value) =>
                setValues((current) => ({
                  ...current,
                  lessonMinimumPaymentAmount: value
                }))
              }
              disabled={isPending}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4">
          <h2 className="text-lg font-semibold text-[#1c4966]">Stripe Fees for Miscellaneous</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Applied to course materials and other miscellaneous payments when the payment total
            reaches the minimum threshold.
          </p>

          <div className="mt-4 grid gap-4">
            <CurrencyInput
              id="misc-fixed-fee"
              label="Fixed fee amount (GBP)"
              value={values.miscellaneousFixedFeeAmount}
              onChange={(value) =>
                setValues((current) => ({
                  ...current,
                  miscellaneousFixedFeeAmount: value
                }))
              }
              disabled={isPending}
            />

            <CurrencyInput
              id="misc-minimum-fee"
              label="Minimum payment amount (GBP)"
              value={values.miscellaneousMinimumPaymentAmount}
              onChange={(value) =>
                setValues((current) => ({
                  ...current,
                  miscellaneousMinimumPaymentAmount: value
                }))
              }
              disabled={isPending}
            />
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <Button type="button" onClick={submit} disabled={isPending}>
          Save Fees
        </Button>
      </div>
    </div>
  );
}
