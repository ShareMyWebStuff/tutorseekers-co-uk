import Link from "next/link";
import type { ReactNode } from "react";
import { FaArrowLeft } from "react-icons/fa";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type BusinessPageShellProps = {
  title: string;
  description?: string;
  backHref: string;
  topAction?: ReactNode;
  children: ReactNode;
};

export function BusinessPageShell({
  title,
  description,
  backHref,
  topAction,
  children
}: BusinessPageShellProps) {
  return (
    <main className="flex-1 py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1280px] space-y-5 px-4 md:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button asChild variant="outline" className="border-[#c8d6e2] bg-white text-[#1c4966]">
            <Link href={backHref}>
              <FaArrowLeft className="mr-2 h-4 w-4" />
              Back to Activity Center
            </Link>
          </Button>
          {topAction ?? null}
        </div>

        <Card className="border-[#d4dce4] bg-card shadow-sm">
          <CardHeader className="space-y-2">
            <CardTitle className="text-2xl text-[#1c4966]">{title}</CardTitle>
            {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
          </CardHeader>
          <CardContent className="space-y-5">{children}</CardContent>
        </Card>
      </section>
    </main>
  );
}
