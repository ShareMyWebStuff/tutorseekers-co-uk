"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarDays, CalendarRange, ChevronLeft, ChevronRight } from "lucide-react";
import { FaArrowLeft } from "react-icons/fa6";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { memberBankRoute } from "@/lib/member/profile-routes";
import type { TutorBankStatementPageData } from "@/lib/business/service";

type TutorBankClientProps = {
  data: TutorBankStatementPageData;
  backHref: string;
  viewMode: "month" | "custom";
  selectedMonth: string;
  currentMonth: string;
  headerLabel: string;
  rangeLabel: string;
};

function shiftMonthKey(monthKey: string, direction: -1 | 1): string {
  const [yearPart, monthPart] = monthKey.split("-");
  const year = Number.parseInt(yearPart ?? "", 10);
  const monthIndex = Number.parseInt(monthPart ?? "", 10) - 1;
  const shifted = new Date(Date.UTC(year, monthIndex + direction, 1));
  return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function TutorBankClient({
  data,
  backHref,
  viewMode,
  selectedMonth,
  currentMonth,
  headerLabel,
  rangeLabel
}: TutorBankClientProps) {
  const router = useRouter();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [fromDate, setFromDate] = useState(data.fromDate);
  const [toDate, setToDate] = useState(data.toDate);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const canGoToNextMonth = selectedMonth < currentMonth;

  useEffect(() => {
    setFromDate(data.fromDate);
    setToDate(data.toDate);
  }, [data.fromDate, data.toDate]);

  function showCurrentMonth() {
    router.push(memberBankRoute({ month: currentMonth }));
  }

  function showPreviousMonth() {
    router.push(memberBankRoute({ month: shiftMonthKey(selectedMonth, -1) }));
  }

  function showNextMonth() {
    router.push(memberBankRoute({ month: shiftMonthKey(selectedMonth, 1) }));
  }

  function applyCustomRange() {
    if (!fromDate || !toDate) {
      setDialogError("Choose both a start date and an end date.");
      return;
    }

    if (fromDate > toDate) {
      setDialogError("The statement start date must be on or before the end date.");
      return;
    }

    setDialogError(null);
    setIsDialogOpen(false);
    router.push(
      memberBankRoute({
        fromDate,
        toDate
      })
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="outline" className="border-[#c8d6e2] bg-white text-[#1c4966]">
          <Link href={backHref}>
            <FaArrowLeft className="h-4 w-4" />
            Back to Activity Centre
          </Link>
        </Button>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="border-[#c8d6e2] bg-white text-[#1c4966]"
            title="Show the bank statement for the current month"
            aria-label="Show the bank statement for the current month"
            onClick={showCurrentMonth}
          >
            <CalendarDays className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="border-[#c8d6e2] bg-white text-[#1c4966]"
            title="Choose a custom statement start and end date"
            aria-label="Choose a custom statement start and end date"
            onClick={() => {
              setDialogError(null);
              setIsDialogOpen(true);
            }}
          >
            <CalendarRange className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <section className="rounded-3xl border border-[#d4dce4] bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <h1 className="text-3xl font-semibold text-[#1c4966] md:text-4xl">Bank</h1>
            <p className="text-sm text-muted-foreground">
              Review money in and money out for the selected statement period.
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-base font-semibold text-[#1c4966]">{headerLabel}</p>
            <p className="text-sm text-muted-foreground">{rangeLabel}</p>
          </div>

          {viewMode === "month" ? (
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="border-[#c8d6e2] bg-white text-[#1c4966]"
                onClick={showPreviousMonth}
                title="Show the previous month"
                aria-label="Show the previous month"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="border-[#c8d6e2] bg-white text-[#1c4966]"
                onClick={showNextMonth}
                title="Show the next month"
                aria-label="Show the next month"
                disabled={!canGoToNextMonth}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          ) : null}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-3xl border border-[#d4dce4] bg-[#f8fafc] p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Money In
          </p>
          <p className="mt-3 text-3xl font-semibold text-[#1c4966]">{data.summary.totalInLabel}</p>
        </div>
        <div className="rounded-3xl border border-[#d4dce4] bg-[#f8fafc] p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Money Out
          </p>
          <p className="mt-3 text-3xl font-semibold text-[#1c4966]">{data.summary.totalOutLabel}</p>
        </div>
        <div className="rounded-3xl border border-[#d4dce4] bg-[#f8fafc] p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Period Change
          </p>
          <p className="mt-3 text-3xl font-semibold text-[#1c4966]">{data.summary.netMovementLabel}</p>
        </div>
      </section>

      <section className="overflow-hidden rounded-3xl border border-[#d4dce4] bg-white shadow-sm">
        <div className="border-b border-[#d4dce4] bg-[#f8fafc] px-5 py-4">
          <h2 className="text-xl font-semibold text-[#1c4966]">Statement Transactions</h2>
        </div>

        {data.transactions.length === 0 ? (
          <div className="px-5 py-8 text-sm text-muted-foreground">
            No bank transactions were recorded in this period.
          </div>
        ) : (
          <>
            <div className="hidden grid-cols-[140px_minmax(0,1fr)_160px_160px] gap-4 border-b border-[#d4dce4] bg-[#f8fafc] px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground md:grid">
              <div>Date</div>
              <div>Details</div>
              <div className="text-right">Money In</div>
              <div className="text-right">Money Out</div>
            </div>

            <div className="divide-y divide-[#eef3f8]">
              {data.transactions.map((transaction) => (
                <div
                  key={transaction.transactionId}
                  className="grid gap-3 px-5 py-4 md:grid-cols-[140px_minmax(0,1fr)_160px_160px] md:items-start md:gap-4"
                >
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-[#1c4966]">{transaction.postedOnLabel}</p>
                    <span
                      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                        transaction.direction === "in"
                          ? "bg-success/10 text-success"
                          : "bg-[#fef3e6] text-[#a25f14]"
                      }`}
                    >
                      {transaction.directionLabel}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-[#1c4966]">{transaction.title}</p>
                    <p className="text-sm text-muted-foreground">{transaction.subtitle}</p>
                  </div>

                  <div className="text-left md:text-right">
                    <p className="text-sm font-semibold text-[#1c4966]">
                      {transaction.moneyInLabel ?? "-"}
                    </p>
                  </div>

                  <div className="text-left md:text-right">
                    <p className="text-sm font-semibold text-[#1c4966]">
                      {transaction.moneyOutLabel ?? "-"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-lg border-[#d4dce4] bg-white">
          <DialogHeader>
            <DialogTitle className="text-[#1c4966]">Custom Statement Range</DialogTitle>
            <DialogDescription>
              Choose the statement start and end date you want to view.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="statement-from-date">Start date</Label>
              <Input
                id="statement-from-date"
                type="date"
                value={fromDate}
                onChange={(event) => setFromDate(event.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="statement-to-date">End date</Label>
              <Input
                id="statement-to-date"
                type="date"
                value={toDate}
                onChange={(event) => setToDate(event.target.value)}
              />
            </div>
          </div>

          {dialogError ? <p className="text-sm text-error">{dialogError}</p> : null}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={applyCustomRange}>
              View Statement
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
