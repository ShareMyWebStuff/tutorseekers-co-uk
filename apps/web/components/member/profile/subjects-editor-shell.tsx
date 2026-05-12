"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FaArrowLeft } from "react-icons/fa";

import { SubjectsEditorPage } from "@/components/member/profile/subjects-editor-page";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { SubjectOption, UserSubject } from "@/lib/member/subject-shared";
import { memberProfileRoute } from "@/lib/member/profile-routes";

type SubjectsEditorShellProps = {
  userId: number;
  subjectOptions: SubjectOption[];
  initialSubjects: UserSubject[];
  backHref?: string;
  backLabel?: string;
};

type BackButtonState = {
  onClick: () => void;
  disabled: boolean;
};

export function SubjectsEditorShell({
  userId,
  subjectOptions,
  initialSubjects,
  backHref,
  backLabel
}: SubjectsEditorShellProps) {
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
        <div className="w-full">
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

        <Card className="w-full overflow-hidden border-[#d4dce4] bg-card shadow-sm">
          <CardHeader className="space-y-4 border-b border-[#dfe7ef] px-6 py-8 text-center md:px-8">
            <CardTitle className="text-3xl font-semibold text-[#102F45] md:text-4xl">Subjects</CardTitle>
            <p className="mx-auto max-w-3xl text-sm text-[#31536A]">
              Choose the subjects and levels you teach, then enter your hourly rate for in-person and/or online lessons.
            </p>
          </CardHeader>

          <div className="grid border-b border-[#dfe7ef] bg-white px-6 py-5 md:grid-cols-4 md:px-8">
            {[
              ["1", "Choose a subject", "Start typing and select a subject from the list."],
              ["2", "Select levels", "Choose one or more levels for this subject."],
              ["3", "Enter your rates", "Add your hourly rate for in-person and/or online."],
              ["4", "Add to your list", "Click Add subject to save it to your profile."]
            ].map(([step, title, copy], index) => (
              <div key={step} className="flex gap-3 py-3 md:py-0">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0F9F8F] text-sm font-semibold text-white">
                  {step}
                </span>
                <div>
                  <p className="text-sm font-semibold text-[#102F45]">{title}</p>
                  <p className="mt-1 max-w-44 text-xs leading-5 text-[#31536A]">{copy}</p>
                </div>
                {index < 3 ? <span className="ml-auto hidden h-px w-6 bg-[#D9E2EC] md:mt-4 md:block" /> : null}
              </div>
            ))}
          </div>

          <CardContent className="space-y-6 p-6 md:p-8">
            <SubjectsEditorPage
              userId={userId}
              subjectOptions={subjectOptions}
              initialSubjects={initialSubjects}
              backHref={backHref}
              onBackButtonStateChange={handleBackButtonStateChange}
            />
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
