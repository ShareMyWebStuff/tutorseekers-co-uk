"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { Alert, AlertDescription } from "@/components/ui/alert";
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
  applyTutorLessonCreditToLessonForSession,
  markTutorMiscellaneousPaymentReceivedForSession,
  saveTutorFinanceExpenseForSession
} from "@/lib/business/actions";
import type { TutorFinancesPageData } from "@/lib/business/service";

type TutorFinancesClientProps = {
  data: TutorFinancesPageData;
};

type ExpenseDraft = {
  expenseCategory: "stationery" | "travel" | "petrol" | "stock" | "other";
  title: string;
  description: string;
  amount: string;
  expenseDate: string;
  stockQuantity: string;
  receiptFile: File | null;
};

function getEmptyDraft(defaultDate: string): ExpenseDraft {
  return {
    expenseCategory: "stationery",
    title: "",
    description: "",
    amount: "",
    expenseDate: defaultDate,
    stockQuantity: "0",
    receiptFile: null
  };
}

async function uploadReceipt(file: File): Promise<{
  bucket: string;
  key: string;
  fileName: string;
}> {
  const request = await fetch("/api/uploads", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      uploadType: "receipt",
      contentType: file.type || "application/octet-stream",
      fileName: file.name
    })
  });

  if (!request.ok) {
    throw new Error("Unable to create a receipt upload right now.");
  }

  const payload = (await request.json()) as {
    ok?: boolean;
    putUrl?: string;
    bucket?: string;
    key?: string;
  };

  if (!payload.ok || !payload.putUrl || !payload.bucket || !payload.key) {
    throw new Error("Receipt upload is not available right now.");
  }

  const uploadResponse = await fetch(payload.putUrl, {
    method: "PUT",
    headers: {
      "Content-Type": file.type || "application/octet-stream"
    },
    body: file
  });

  if (!uploadResponse.ok) {
    throw new Error("Receipt upload failed.");
  }

  return {
    bucket: payload.bucket,
    key: payload.key,
    fileName: file.name
  };
}

export function TutorFinancesClient({ data }: TutorFinancesClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [paymentFilter, setPaymentFilter] = useState<"all" | "lesson" | "miscellaneous">("all");
  const [draft, setDraft] = useState<ExpenseDraft>(getEmptyDraft(data.toDate));
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const filteredPayments = data.payments.filter(
    (payment) => paymentFilter === "all" || payment.paymentKind === paymentFilter
  );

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

  function saveExpense() {
    setErrorMessage(null);
    setSuccessMessage(null);

    startTransition(() => {
      void (async () => {
        try {
          let receiptBucket = "";
          let receiptKey = "";
          let receiptFileName = "";

          if (draft.receiptFile) {
            const upload = await uploadReceipt(draft.receiptFile);
            receiptBucket = upload.bucket;
            receiptKey = upload.key;
            receiptFileName = upload.fileName;
          }

          const result = await saveTutorFinanceExpenseForSession({
            expenseCategory: draft.expenseCategory,
            title: draft.title,
            description: draft.description,
            amount: draft.amount,
            expenseDate: draft.expenseDate,
            stockQuantity: draft.stockQuantity,
            receiptBucket,
            receiptKey,
            receiptFileName
          });

          if (!result.ok) {
            setErrorMessage(result.message);
            return;
          }

          setSuccessMessage(result.message);
          setDraft(getEmptyDraft(data.toDate));
          setIsDialogOpen(false);
          router.refresh();
        } catch (error) {
          setErrorMessage(error instanceof Error ? error.message : "Unable to save the expense.");
        }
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

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Gross Payments
          </p>
          <p className="mt-2 text-lg font-semibold text-[#1c4966]">{data.summary.grossPaymentsLabel}</p>
        </div>
        <div className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Platform Fees
          </p>
          <p className="mt-2 text-lg font-semibold text-[#1c4966]">{data.summary.platformFeesLabel}</p>
        </div>
        <div className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Net Payments
          </p>
          <p className="mt-2 text-lg font-semibold text-[#1c4966]">{data.summary.netPaymentsLabel}</p>
        </div>
        <div className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Expenses
          </p>
          <p className="mt-2 text-lg font-semibold text-[#1c4966]">{data.summary.expensesLabel}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#d4dce4] bg-white p-4">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-[#1c4966]">Tutor Finances</h2>
          <p className="text-sm text-muted-foreground">
            Remaining prepaid lessons: {data.summary.remainingLessonCredits}. Unpaid lessons in
            this range: {data.summary.unpaidLessons}.
          </p>
        </div>
        <Button type="button" onClick={() => setIsDialogOpen(true)} disabled={isPending}>
          Add Purchase / Expense
        </Button>
      </div>

      <div className="rounded-2xl border border-[#d4dce4] bg-white p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-[#1c4966]">Payments Received</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Filter between lesson payments and miscellaneous payments.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant={paymentFilter === "all" ? "default" : "outline"}
              disabled={isPending}
              onClick={() => setPaymentFilter("all")}
            >
              All
            </Button>
            <Button
              type="button"
              variant={paymentFilter === "lesson" ? "default" : "outline"}
              disabled={isPending}
              onClick={() => setPaymentFilter("lesson")}
            >
              Lessons
            </Button>
            <Button
              type="button"
              variant={paymentFilter === "miscellaneous" ? "default" : "outline"}
              disabled={isPending}
              onClick={() => setPaymentFilter("miscellaneous")}
            >
              Miscellaneous
            </Button>
          </div>
        </div>

        {filteredPayments.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No payments were received in this date range.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {filteredPayments.map((payment) => (
              <div key={payment.paymentOrderId} className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-[#1c4966]">{payment.productTitle}</p>
                    <p className="text-sm text-muted-foreground">
                      {payment.purchaserLabel} • {payment.productTypeLabel}
                    </p>
                  </div>
                  <p className="text-sm text-muted-foreground">{payment.paidAtLabel}</p>
                </div>
                <div className="mt-3 flex flex-wrap gap-4 text-sm text-[#1c4966]">
                  <span>Gross: {payment.grossAmountLabel}</span>
                  <span>Fee: {payment.platformFeeAmountLabel}</span>
                  <span>Net: {payment.netAmountLabel}</span>
                  {payment.lessonCreditCount > 0 ? (
                    <span>
                      Credits left: {payment.remainingLessonCredits} / {payment.lessonCreditCount}
                    </span>
                  ) : null}
                </div>
                {payment.paymentKind === "miscellaneous" ? (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm text-muted-foreground">
                      {payment.isMiscellaneousReceived
                        ? `Marked as received on ${payment.miscellaneousReceivedAtLabel}`
                        : "Waiting to be marked as received by the parent or student."}
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={isPending || payment.isMiscellaneousReceived}
                      onClick={() =>
                        runAction(() =>
                          markTutorMiscellaneousPaymentReceivedForSession({
                            paymentOrderId: payment.paymentOrderId
                          })
                        )
                      }
                    >
                      {payment.isMiscellaneousReceived ? "Marked Received" : "Mark as Received"}
                    </Button>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-[#d4dce4] bg-white p-5">
        <h2 className="text-xl font-semibold text-[#1c4966]">Lessons Taught but Not Paid</h2>
        {data.unpaidLessons.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No unpaid lessons were found in this date range.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {data.unpaidLessons.map((lesson) => (
              <div key={lesson.lessonBookingId} className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-[#1c4966]">{lesson.lessonLabel}</p>
                    <p className="text-sm text-muted-foreground">{lesson.studentLabel}</p>
                    <p className="mt-2 text-sm text-[#1c4966]">
                      Compatible prepaid lessons: {lesson.compatibleCredits}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isPending || !lesson.canApplyCredit}
                    onClick={() =>
                      runAction(() =>
                        applyTutorLessonCreditToLessonForSession({
                          lessonBookingId: lesson.lessonBookingId
                        })
                      )
                    }
                  >
                    Apply Prepaid Lesson
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-[#d4dce4] bg-white p-5">
        <h2 className="text-xl font-semibold text-[#1c4966]">Purchases / Expenses</h2>
        {data.expenses.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No purchases or expenses were added in this date range.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {data.expenses.map((expense) => (
              <div key={expense.financeExpenseId} className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-[#1c4966]">{expense.title}</p>
                    <p className="text-sm text-muted-foreground">
                      {expense.categoryLabel} • {expense.expenseDateLabel}
                    </p>
                  </div>
                  <p className="font-medium text-[#1c4966]">{expense.amountLabel}</p>
                </div>
                {expense.description ? (
                  <p className="mt-3 text-sm text-muted-foreground">{expense.description}</p>
                ) : null}
                {expense.receiptFileName ? (
                  <p className="mt-2 text-sm text-[#1c4966]">Receipt: {expense.receiptFileName}</p>
                ) : null}
                {expense.remainingStockQuantity > 0 ? (
                  <p className="mt-2 text-sm text-[#1c4966]">
                    Stock remaining: {expense.remainingStockQuantity} of {expense.stockQuantity}
                  </p>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-[#d4dce4] bg-white p-5">
        <h2 className="text-xl font-semibold text-[#1c4966]">Stock on Hand</h2>
        {data.stockItems.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No stock items are currently recorded.</p>
        ) : (
          <div className="mt-4 space-y-2 text-sm text-[#1c4966]">
            {data.stockItems.map((item) => (
              <div key={item.financeExpenseId} className="rounded-xl border border-[#d4dce4] bg-[#f8fafc] px-4 py-3">
                {item.title} • {item.remainingStockQuantity} remaining
              </div>
            ))}
          </div>
        )}
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl border-[#d4dce4] bg-white">
          <DialogHeader>
            <DialogTitle className="text-[#1c4966]">Add Purchase / Expense</DialogTitle>
            <DialogDescription>
              Record business spending such as stationery, mileage, petrol, or stock. Receipt
              uploads are stored in the private S3 documents bucket.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="expense-category">Category</Label>
              <select
                id="expense-category"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={draft.expenseCategory}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    expenseCategory: event.target.value as ExpenseDraft["expenseCategory"]
                  }))
                }
                disabled={isPending}
              >
                <option value="stationery">Stationery</option>
                <option value="travel">Travel / mileage</option>
                <option value="petrol">Petrol</option>
                <option value="stock">Stock / inventory</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="expense-date">Date</Label>
              <Input
                id="expense-date"
                type="date"
                value={draft.expenseDate}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, expenseDate: event.target.value }))
                }
                disabled={isPending}
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="expense-title">Title</Label>
              <Input
                id="expense-title"
                value={draft.title}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, title: event.target.value }))
                }
                disabled={isPending}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="expense-amount">Amount</Label>
              <Input
                id="expense-amount"
                inputMode="decimal"
                value={draft.amount}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, amount: event.target.value }))
                }
                disabled={isPending}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="expense-stock">Stock quantity</Label>
              <Input
                id="expense-stock"
                inputMode="numeric"
                value={draft.expenseCategory === "stock" ? draft.stockQuantity : "0"}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, stockQuantity: event.target.value }))
                }
                disabled={isPending || draft.expenseCategory !== "stock"}
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="expense-description">Description</Label>
              <Textarea
                id="expense-description"
                rows={4}
                value={draft.description}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, description: event.target.value }))
                }
                disabled={isPending}
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="expense-receipt">Receipt upload</Label>
              <Input
                id="expense-receipt"
                type="file"
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    receiptFile: event.target.files?.[0] ?? null
                  }))
                }
                disabled={isPending}
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)} disabled={isPending}>
              Cancel
            </Button>
            <Button type="button" onClick={saveExpense} disabled={isPending}>
              Save Expense
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
