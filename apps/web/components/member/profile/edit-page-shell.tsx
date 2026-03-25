import Link from "next/link";
import { FaArrowLeft } from "react-icons/fa";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { memberProfileRoute } from "@/lib/member/profile-routes";

type EditPageShellProps = {
  userId: number;
  title: string;
  description: string;
  backHref?: string;
  backLabel?: string;
  children: ReactNode;
};

export function EditPageShell({
  userId,
  title,
  description,
  backHref,
  backLabel,
  children
}: EditPageShellProps) {
  return (
    <main className="flex-1 py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1280px] space-y-5 px-4 md:px-6">
        <Button asChild variant="outline" className="border-[#c8d6e2] bg-white text-[#1c4966]">
          <Link href={backHref ?? memberProfileRoute(userId)}>
            <FaArrowLeft className="h-4 w-4" />
            {backLabel ?? "Back to Profile"}
          </Link>
        </Button>

        <Card className="border-[#d4dce4] bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="text-2xl text-[#1c4966]">{title}</CardTitle>
            <p className="text-sm text-muted-foreground">{description}</p>
          </CardHeader>
          <CardContent className="space-y-5">{children}</CardContent>
        </Card>
      </section>
    </main>
  );
}
