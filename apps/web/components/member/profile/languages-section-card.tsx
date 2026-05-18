import { Languages } from "lucide-react";

import { SectionCard } from "@/components/member/profile/section-card";
import type { UserLanguage } from "@/lib/member/language-data";
import { memberProfileSectionRoute } from "@/lib/member/profile-routes";

type LanguagesSectionCardProps = {
  userId: number;
  languages: UserLanguage[];
  showEditButton?: boolean;
};

function toNativeLabel(isNative: boolean): string {
  return isNative ? "Yes" : "No";
}

function formatCompactLanguageLabel(language: UserLanguage): string {
  return language.native ? `${language.language} (native)` : language.language;
}

export function LanguagesSectionCard({
  userId,
  languages,
  showEditButton = true
}: LanguagesSectionCardProps) {
  return (
    <SectionCard
      title="Languages"
      titleIcon={Languages}
      actionLabel={showEditButton ? "Edit" : undefined}
      actionHref={showEditButton ? memberProfileSectionRoute(userId, "languages") : undefined}
    >
      <div className="overflow-hidden rounded-lg border border-[#d4dce4]">
        <div className="lg:hidden">
          <table className="w-full border-collapse text-sm">
            <thead className="bg-[#eef4fa] text-left text-[#1c4966]">
              <tr>
                <th className="px-3 py-3 font-semibold sm:px-4">Language</th>
                <th className="px-3 py-3 text-right font-semibold sm:px-4">Written</th>
                <th className="px-3 py-3 text-right font-semibold sm:px-4">Spoken</th>
              </tr>
            </thead>

            <tbody className="bg-white">
              {languages.length === 0 ? (
                <tr className="border-t border-[#e5edf5]">
                  <td colSpan={3} className="px-4 py-8 text-center text-sm text-muted-foreground">
                    No languages entered.
                  </td>
                </tr>
              ) : (
                languages.map((language) => (
                  <tr key={language.languageId} className="border-t border-[#e5edf5]">
                    <td className="break-words px-3 py-3 font-semibold text-[#1c4966] sm:px-4">
                      {formatCompactLanguageLabel(language)}
                    </td>
                    <td className="break-words px-3 py-3 text-right text-[#1c4966] sm:px-4">
                      {language.writtenProficiency}
                    </td>
                    <td className="break-words px-3 py-3 text-right text-[#1c4966] sm:px-4">
                      {language.spokenProficiency}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="hidden lg:block">
          <table className="w-full table-fixed border-collapse text-sm">
            <thead className="bg-[#eef4fa] text-left text-[#1c4966]">
              <tr>
                <th className="w-[28%] px-4 py-3 font-semibold">Language</th>
                <th className="w-[29%] px-4 py-3 font-semibold">Written Proficiency</th>
                <th className="w-[29%] px-4 py-3 font-semibold">Spoken Proficiency</th>
                <th className="w-[14%] px-4 py-3 font-semibold">Native</th>
              </tr>
            </thead>

            <tbody className="bg-white">
              {languages.length === 0 ? (
                <tr className="border-t border-[#e5edf5]">
                  <td colSpan={4} className="px-4 py-8 text-center text-sm text-muted-foreground">
                    No languages entered.
                  </td>
                </tr>
              ) : (
                languages.map((language) => (
                  <tr key={language.languageId} className="border-t border-[#e5edf5]">
                    <td className="break-words px-4 py-3 text-[#1c4966]">{language.language}</td>
                    <td className="break-words px-4 py-3 text-[#1c4966]">{language.writtenProficiency}</td>
                    <td className="break-words px-4 py-3 text-[#1c4966]">{language.spokenProficiency}</td>
                    <td className="px-4 py-3 text-[#1c4966]">{toNativeLabel(language.native)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </SectionCard>
  );
}
