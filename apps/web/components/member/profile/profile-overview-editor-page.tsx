"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FaArrowLeft } from "react-icons/fa";

import { ProfileOverviewForm } from "@/components/member/profile/profile-overview-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { ProfileOverviewCountryOption } from "@/lib/member/profile-overview-data";
import type { ProfileOverviewFormValues } from "@/lib/member/profile-overview-schema";
import { memberProfileRoute } from "@/lib/member/profile-routes";

type ProfileOverviewEditorPageProps = {
  userId: number;
  initialValues: ProfileOverviewFormValues;
  profileTitleError: string | null;
  countryOptions: ProfileOverviewCountryOption[];
  showParentStudentFieldsOnly?: boolean;
};

type BackButtonState = {
  onClick: () => void;
  disabled: boolean;
};

export function ProfileOverviewEditorPage({
  userId,
  initialValues,
  profileTitleError,
  countryOptions,
  showParentStudentFieldsOnly = false
}: ProfileOverviewEditorPageProps) {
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
        <div className={showParentStudentFieldsOnly ? "w-full" : "mx-auto w-full max-w-[980px]"}>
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

        {showParentStudentFieldsOnly ? (
          <div className="w-full space-y-5">
            <header className="space-y-2">
              <h1 className="text-3xl font-semibold text-[#102F45] md:text-4xl">
                Profile Details
              </h1>
              <p className="max-w-3xl text-sm leading-6 text-[#52677A]">
                These details help tutors understand who you are and where you're based.
              </p>
            </header>

            <ProfileOverviewForm
              userId={userId}
              initialValues={initialValues}
              profileTitleError={profileTitleError}
              countryOptions={countryOptions}
              showParentStudentFieldsOnly
              parentStudentLayout
              onBackButtonStateChange={handleBackButtonStateChange}
            />
          </div>
        ) : (
        <Card className="mx-auto w-full max-w-[980px] rounded-2xl border-[#d4dce4] bg-card shadow-sm">
          <CardContent className="p-6 md:p-8">
            <ProfileOverviewForm
              userId={userId}
              initialValues={initialValues}
              profileTitleError={profileTitleError}
              countryOptions={countryOptions}
              showParentStudentFieldsOnly={showParentStudentFieldsOnly}
              onBackButtonStateChange={handleBackButtonStateChange}
            />
          </CardContent>
        </Card>
        )}
      </section>
    </main>
  );
}
