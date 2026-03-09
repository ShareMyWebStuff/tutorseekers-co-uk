import Link from "next/link";

import type { VerificationAction } from "@/lib/member/verification-data";
import { VerificationStatusBadge } from "@/components/member/verification/verification-status-badge";
import { Button } from "@/components/ui/button";

type VerificationItemRowProps = {
  title: string;
  description: string;
  statusLabel: string;
  statusTone: "success" | "secondary" | "destructive" | "warning";
  note?: string | null;
  action?: VerificationAction | null;
};

export function VerificationItemRow({
  title,
  description,
  statusLabel,
  statusTone,
  note,
  action
}: VerificationItemRowProps) {
  const isWarning = statusTone === "warning";

  return (
    <div
      className={
        isWarning
          ? "rounded-lg border border-[#e6b25c] bg-[#fffcf4] p-4"
          : "rounded-lg border border-[#d4dce4] bg-[#f8fafc] p-4"
      }
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-[#1c4966]">{title}</h3>
            <VerificationStatusBadge label={statusLabel} tone={statusTone} />
          </div>
          <p className="text-sm text-muted-foreground">{description}</p>
          {note ? (
            isWarning ? (
              <div className="rounded-md border border-[#e6b25c] bg-[#fff6e2] px-3 py-2">
                <p className="mb-1 text-xs font-semibold uppercase tracking-[0.08em] text-[#ad6704]">
                  Changes requested
                </p>
                <p className="whitespace-pre-wrap text-sm text-[#1c4966]">{note}</p>
              </div>
            ) : (
              <p className="whitespace-pre-wrap text-sm text-[#1c4966]">{note}</p>
            )
          ) : null}
        </div>

        {action ? (
          action.disabled ? (
            <Button type="button" size="sm" disabled className="w-full md:w-auto">
              {action.label}
            </Button>
          ) : (
            <Button asChild type="button" size="sm" className="w-full md:w-auto">
              <Link href={action.href}>{action.label}</Link>
            </Button>
          )
        ) : null}
      </div>
    </div>
  );
}
