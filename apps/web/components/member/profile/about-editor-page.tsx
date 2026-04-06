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
  aboutYouPlaceholder
}: AboutEditorPageProps) {
  const router = useRouter();
  const profileRoute = useMemo(() => memberProfileRoute(userId), [userId]);
  const backActionRef = useRef<() => void>(() => {
    router.push(profileRoute);
  });
  const [isBackDisabled, setIsBackDisabled] = useState(false);

  const handleBackButtonStateChange = useCallback((state: BackButtonState) => {
    backActionRef.current = state.onClick;
    setIsBackDisabled((previous) => (previous === state.disabled ? previous : state.disabled));
  }, []);

  return (
    <main className="flex-1 py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1280px] space-y-5 px-4 md:px-6">
        <div className="mx-auto w-full max-w-[920px]">
          <Button
            type="button"
            variant="outline"
            className="border-[#c8d6e2] bg-white text-[#1c4966]"
            onClick={() => backActionRef.current()}
            disabled={isBackDisabled}
          >
            <FaArrowLeft className="h-4 w-4" />
            Back to Profile
          </Button>
        </div>

        <Card className="mx-auto w-full max-w-[920px] border-[#d4dce4] bg-card shadow-sm">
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
              onBackButtonStateChange={handleBackButtonStateChange}
            />
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
