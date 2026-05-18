"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { getSubjectImage } from "@/lib/member/subject-images";
import type { UserSubject } from "@/lib/member/subject-shared";

type SubjectGroup = {
  subjectId: number;
  subject: string;
  levels: UserSubject[];
};

type SubjectsTaughtListProps = {
  subjects: UserSubject[];
};

function groupSubjects(subjects: UserSubject[]): SubjectGroup[] {
  const grouped = new Map<number, SubjectGroup>();

  for (const subject of subjects) {
    const existing = grouped.get(subject.subjectId);
    if (existing) {
      existing.levels.push(subject);
      continue;
    }

    grouped.set(subject.subjectId, {
      subjectId: subject.subjectId,
      subject: subject.subject,
      levels: [subject]
    });
  }

  return Array.from(grouped.values()).map((group) => ({
    ...group,
    levels: [...group.levels].sort((left, right) => left.subLevelId - right.subLevelId)
  }));
}

function formatAmount(rate: number, includePennies: boolean): string {
  return includePennies ? `£${rate.toFixed(2)}` : `£${Number.isInteger(rate) ? rate.toFixed(0) : rate.toFixed(2)}`;
}

function formatLevelRate(rate: number | null): string {
  if (rate === null || !Number.isFinite(rate)) {
    return "-";
  }

  if (rate === 0) {
    return "£ -";
  }

  return formatAmount(rate, true);
}

function formatRateRange(rates: Array<number | null>): string {
  const numericRates = rates.filter((rate): rate is number => typeof rate === "number" && Number.isFinite(rate) && rate > 0);

  if (numericRates.length === 0) {
    return rates.some((rate) => rate === 0) ? "£ -" : "-";
  }

  const minimum = Math.min(...numericRates);
  const maximum = Math.max(...numericRates);
  if (minimum === maximum) {
    return formatAmount(minimum, false);
  }

  return `${formatAmount(minimum, false)}-${formatAmount(maximum, false)}`;
}

function pluralizeLevels(count: number): string {
  return `${count} level${count === 1 ? "" : "s"}`;
}

export function SubjectsTaughtList({ subjects }: SubjectsTaughtListProps) {
  const groups = useMemo(() => groupSubjects(subjects), [subjects]);
  const [expandedSubjectIds, setExpandedSubjectIds] = useState<Set<number>>(
    () => new Set()
  );

  function toggleSubject(subjectId: number) {
    setExpandedSubjectIds((current) => {
      const next = new Set(current);
      if (next.has(subjectId)) {
        next.delete(subjectId);
      } else {
        next.add(subjectId);
      }
      return next;
    });
  }

  if (groups.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-[#c8d6e2] bg-[#f8fafc] px-4 py-8 text-center text-sm text-muted-foreground">
        No subjects entered.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-[#d4dce4] bg-white">
      <div className="hidden grid-cols-[minmax(0,56%)_22%_22%] gap-3 border-b border-[#d4dce4] bg-[#eef4fa] px-4 py-3 text-sm font-semibold text-[#1c4966] md:grid md:grid-cols-[minmax(0,46%)_18%_18%_18%]">
        <div>Subject</div>
        <div className="text-right">In-person</div>
        <div className="text-right">Online</div>
        <div className="hidden md:block" aria-hidden="true" />
      </div>

      <div className="divide-y divide-[#d4dce4]">
        {groups.map((group) => {
          const isExpanded = expandedSubjectIds.has(group.subjectId);
          const image = getSubjectImage(group.subject);

          return (
            <div key={group.subjectId} className="bg-white">
              <div className="grid grid-cols-1 items-center gap-3 px-4 py-4 md:grid-cols-[minmax(0,46%)_18%_18%_18%]">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#b9d8d5] bg-[#e8f7f5]">
                    <Image
                      src={image.src}
                      alt={image.alt}
                      width={44}
                      height={44}
                      unoptimized
                      className="h-11 w-11"
                    />
                  </div>
                  <div className="min-w-0">
                    <h3 className="break-words text-base font-semibold text-[#102F45]">{group.subject}</h3>
                    <p className="mt-1 hidden text-xs text-[#52677A] md:block">{pluralizeLevels(group.levels.length)}</p>
                  </div>
                </div>

                <div className="hidden min-w-0 text-right text-[#1c4966] md:block">
                  <span className="text-sm font-medium">
                    {formatRateRange(group.levels.map((level) => level.inPerson))}
                  </span>
                </div>

                <div className="hidden min-w-0 text-right text-[#1c4966] md:block">
                  <span className="text-sm font-medium">
                    {formatRateRange(group.levels.map((level) => level.online))}
                  </span>
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  className="hidden h-auto w-fit justify-self-start px-0 py-1 text-sm font-semibold text-[#0F766E] hover:bg-transparent hover:text-[#0B5F59] md:inline-flex md:justify-self-end"
                  onClick={() => toggleSubject(group.subjectId)}
                >
                  {isExpanded ? "Hide levels" : "Show levels"}
                  {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                </Button>
              </div>

              <div className="block px-4 pb-4 md:hidden">
                <div className="divide-y divide-[#e5edf5]">
                  {group.levels.map((level) => (
                    <div
                      key={level.subLevelId}
                      className="grid grid-cols-[minmax(0,56%)_22%_22%] gap-3 py-2 text-sm"
                    >
                      <div className="break-words text-[#102F45]">{level.levelItem}</div>
                      <div className="text-right font-medium text-[#102F45]">
                        {formatLevelRate(level.inPerson)}
                      </div>
                      <div className="text-right font-medium text-[#102F45]">
                        {formatLevelRate(level.online)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {isExpanded ? (
                <div className="hidden px-4 pb-4 md:block">
                  <div className="overflow-hidden rounded-lg border border-[#d4dce4]">
                    <table className="w-full table-fixed border-collapse text-sm">
                      <colgroup>
                        <col className="w-[46%]" />
                        <col className="w-[18%]" />
                        <col className="w-[18%]" />
                        <col className="w-[18%]" />
                      </colgroup>
                      <thead className="bg-[#eef4fa] text-left text-[#1c4966]">
                        <tr>
                          <th className="px-4 py-3 font-semibold">Level</th>
                          <th className="px-4 py-3 text-right font-semibold">In-person</th>
                          <th className="px-4 py-3 text-right font-semibold">Online</th>
                          <th className="px-4 py-3" aria-hidden="true" />
                        </tr>
                      </thead>
                      <tbody className="bg-white">
                        {group.levels.map((level) => (
                          <tr key={level.subLevelId} className="border-t border-[#d4dce4]">
                            <td className="break-words px-4 py-3 text-[#102F45]">{level.levelItem}</td>
                            <td className="px-4 py-3 text-right font-medium text-[#102F45]">
                              {formatLevelRate(level.inPerson)}
                            </td>
                            <td className="px-4 py-3 text-right font-medium text-[#102F45]">
                              {formatLevelRate(level.online)}
                            </td>
                            <td className="px-4 py-3" aria-hidden="true" />
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
