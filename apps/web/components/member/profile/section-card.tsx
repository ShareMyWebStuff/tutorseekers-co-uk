import Link from "next/link";
import type { ElementType, ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type SectionCardProps = {
  title: string;
  titleIcon?: ElementType<{ className?: string; "aria-hidden"?: boolean }>;
  titleBadge?: ReactNode;
  titleAction?: ReactNode;
  actionHref?: string;
  actionLabel?: string;
  children: ReactNode;
};

export function SectionCard({
  title,
  titleIcon: TitleIcon,
  titleBadge,
  titleAction,
  actionHref,
  actionLabel,
  children
}: SectionCardProps) {
  return (
    <Card className="min-w-0 overflow-hidden border-[#d4dce4] bg-card shadow-sm">
      <CardHeader className="pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            {TitleIcon ? (
              <TitleIcon className="h-5 w-5 shrink-0 text-[#0F766E]" aria-hidden={true} />
            ) : null}
            <CardTitle className="min-w-0 text-xl text-[#1c4966]">{title}</CardTitle>
            {titleBadge}
          </div>

          {titleAction ? (
            titleAction
          ) : actionHref && actionLabel ? (
            <Button asChild size="sm">
              <Link href={actionHref}>{actionLabel}</Link>
            </Button>
          ) : null}
        </div>
      </CardHeader>

      <CardContent className="pt-0">{children}</CardContent>
    </Card>
  );
}
