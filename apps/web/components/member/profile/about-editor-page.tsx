"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FaArrowLeft } from "react-icons/fa";

import { AboutEditForm } from "@/components/member/profile/about-edit-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { AboutFormValues } from "@/lib/member/about-schema";
import { memberProfileRoute } from "@/lib/member/profile-routes";

type AboutEditorPageProps = {
  userId: number;
  title: string;
  description: string;
  initialValues: AboutFormValues;
  adminErrors: AboutFormValues;
  showAdminErrors: boolean;
  showTeachingSections?: boolean;
  aboutYouPlaceholder?: string;
  wideLayout?: boolean;
  tutorLayout?: boolean;
  parentStudentLayout?: boolean;
  backHref?: string;
  backLabel?: string;
};

type BackButtonState = {
  onClick: () => void;
  disabled: boolean;
};

export function AboutEditorPage({
  userId,
  title,
  description,
  initialValues,
  adminErrors,
  showAdminErrors,
  showTeachingSections,
  aboutYouPlaceholder,
  wideLayout,
  tutorLayout,
  parentStudentLayout,
  backHref,
  backLabel
}: AboutEditorPageProps) {
  const router = useRouter();
  const profileRoute = useMemo(() => memberProfileRoute(userId), [userId]);
  const backRoute = backHref ?? profileRoute;
  const backActionRef = useRef<() => void>(() => {
    router.push(backRoute);
  });
  const [isBackDisabled, setIsBackDisabled] = useState(false);

  const handleBackButtonStateChange = useCallback((state: BackButtonState) => {
    backActionRef.current = state.onClick;
    setIsBackDisabled((previous) => (previous === state.disabled ? previous : state.disabled));
  }, []);

  return (
    <main className="flex-1 py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1280px] space-y-5 px-4 md:px-6">
        <div className={wideLayout ? "w-full" : "mx-auto w-full max-w-[920px]"}>
          <Button
            type="button"
            variant="outline"
            className="border-[#c8d6e2] bg-white text-[#1c4966]"
            onClick={() => backActionRef.current()}
            disabled={isBackDisabled}
          >
            <FaArrowLeft className="h-4 w-4" />
            {backLabel ?? "Back to Profile"}
          </Button>
        </div>

        {parentStudentLayout || tutorLayout ? (
          <div className="w-full">
            <header className={tutorLayout ? "sr-only" : "space-y-2"}>
              <h1 className="text-3xl font-semibold text-[#102F45] md:text-4xl">{title}</h1>
              <p className="text-sm text-[#31536A]">{description}</p>
            </header>

            <AboutEditForm
              userId={userId}
              initialValues={initialValues}
              adminErrors={adminErrors}
              showAdminErrors={showAdminErrors}
              showTeachingSections={showTeachingSections}
              aboutYouPlaceholder={aboutYouPlaceholder}
              backHref={backHref}
              parentStudentLayout={parentStudentLayout}
              tutorLayout={tutorLayout}
              onBackButtonStateChange={handleBackButtonStateChange}
            />
          </div>
        ) : (
          <Card
            className={
              wideLayout
                ? "w-full border-[#d4dce4] bg-card shadow-sm"
                : "mx-auto w-full max-w-[920px] border-[#d4dce4] bg-card shadow-sm"
            }
          >
            <CardHeader className="space-y-2 text-center">
              <CardTitle className="text-2xl text-[#1c4966] md:text-3xl">{title}</CardTitle>
              <p className="text-sm text-muted-foreground">{description}</p>
            </CardHeader>

            <CardContent>
              <AboutEditForm
                userId={userId}
                initialValues={initialValues}
                adminErrors={adminErrors}
                showAdminErrors={showAdminErrors}
                showTeachingSections={showTeachingSections}
                aboutYouPlaceholder={aboutYouPlaceholder}
                backHref={backHref}
                onBackButtonStateChange={handleBackButtonStateChange}
              />
            </CardContent>
          </Card>
        )}
      </section>
    </main>
  );
}
