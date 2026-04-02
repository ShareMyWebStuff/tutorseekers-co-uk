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

export function LanguagesSectionCard({
  userId,
  languages,
  showEditButton = true
}: LanguagesSectionCardProps) {
  return (
    <SectionCard
      title="Languages"
      actionLabel={showEditButton ? "Edit" : undefined}
      actionHref={showEditButton ? memberProfileSectionRoute(userId, "languages") : undefined}
    >
      <div className="overflow-hidden rounded-lg border border-[#d4dce4]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead className="bg-[#eef4fa] text-left text-[#1c4966]">
              <tr>
                <th className="px-4 py-3 font-semibold">Language</th>
                <th className="px-4 py-3 font-semibold">Written Proficiency</th>
                <th className="px-4 py-3 font-semibold">Spoken Proficiency</th>
                <th className="px-4 py-3 font-semibold">Native</th>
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
                    <td className="px-4 py-3 text-[#1c4966]">{language.language}</td>
                    <td className="px-4 py-3 text-[#1c4966]">{language.writtenProficiency}</td>
                    <td className="px-4 py-3 text-[#1c4966]">{language.spokenProficiency}</td>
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
