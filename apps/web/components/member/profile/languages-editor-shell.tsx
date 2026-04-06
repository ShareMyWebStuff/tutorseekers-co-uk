"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FaArrowLeft } from "react-icons/fa";

import { LanguagesEditorPage } from "@/components/member/profile/languages-editor-page";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type {
  LanguageOption,
  ProficiencyOption,
  UserLanguage
} from "@/lib/member/language-data";
import { memberProfileRoute } from "@/lib/member/profile-routes";

type LanguagesEditorShellProps = {
  userId: number;
  languageOptions: LanguageOption[];
  proficiencyOptions: ProficiencyOption[];
  initialLanguages: UserLanguage[];
};

type BackButtonState = {
  onClick: () => void;
  disabled: boolean;
};

export function LanguagesEditorShell({
  userId,
  languageOptions,
  proficiencyOptions,
  initialLanguages
}: LanguagesEditorShellProps) {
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
        <div className="mx-auto w-full max-w-[980px]">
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

        <Card className="mx-auto w-full max-w-[980px] border-[#d4dce4] bg-card shadow-sm">
          <CardHeader className="space-y-3 border-b border-[#dfe7ef] text-center">
            <CardTitle className="text-2xl text-[#1c4966] md:text-3xl">Languages</CardTitle>
          </CardHeader>

          <CardContent className="space-y-6">
            <LanguagesEditorPage
              userId={userId}
              languageOptions={languageOptions}
              proficiencyOptions={proficiencyOptions}
              initialLanguages={initialLanguages}
              onBackButtonStateChange={handleBackButtonStateChange}
            />
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
