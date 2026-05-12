import { SectionCard } from "@/components/member/profile/section-card";
import {
  formatPoundRate,
  type UserSubject
} from "@/lib/member/subject-shared";
import { memberProfileSectionRoute } from "@/lib/member/profile-routes";

type SubjectsSectionCardProps = {
  userId: number;
  subjects: UserSubject[];
  showEditButton?: boolean;
};

export function SubjectsSectionCard({
  userId,
  subjects,
  showEditButton = true
}: SubjectsSectionCardProps) {
  return (
    <SectionCard
      title="Subjects Taught"
      actionLabel={showEditButton ? "Edit" : undefined}
      actionHref={showEditButton ? memberProfileSectionRoute(userId, "subjects") : undefined}
    >
      <div className="overflow-hidden rounded-lg border border-[#d4dce4]">
        <div className="lg:hidden">
          <table className="w-full border-collapse text-sm">
            <thead className="bg-[#eef4fa] text-left text-[#1c4966]">
              <tr>
                <th className="px-4 py-3 font-semibold">Subject</th>
                <th className="px-4 py-3 text-right font-semibold">In-person</th>
                <th className="px-4 py-3 text-right font-semibold">Online</th>
              </tr>
            </thead>

            <tbody className="bg-white">
              {subjects.length === 0 ? (
                <tr className="border-t border-[#e5edf5]">
                  <td colSpan={3} className="px-4 py-8 text-center text-sm text-muted-foreground">
                    No subjects entered.
                  </td>
                </tr>
              ) : (
                subjects.map((subject) => (
                  <tr
                    key={`${subject.subjectId}-${subject.subLevelId}`}
                    className="border-t border-[#e5edf5]"
                  >
                    <td className="px-4 py-3 text-[#1c4966]">
                      <span className="block font-semibold">{subject.subject}</span>
                      <span className="mt-1 block text-xs text-[#52677A]">{subject.levelItem}</span>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-[#1c4966]">
                      {formatPoundRate(subject.inPerson)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-[#1c4966]">
                      {formatPoundRate(subject.online)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="hidden overflow-x-auto lg:block">
          <table className="w-full table-fixed border-collapse text-sm">
            <thead className="bg-[#eef4fa] text-left text-[#1c4966]">
              <tr>
                <th className="w-[26%] px-4 py-3 font-semibold">Subject</th>
                <th className="w-[30%] px-4 py-3 font-semibold">Level</th>
                <th className="w-[22%] px-4 py-3 font-semibold">In-Person</th>
                <th className="w-[22%] px-4 py-3 font-semibold">Online</th>
              </tr>
            </thead>

            <tbody className="bg-white">
              {subjects.length === 0 ? (
                <tr className="border-t border-[#e5edf5]">
                  <td colSpan={4} className="px-4 py-8 text-center text-sm text-muted-foreground">
                    No subjects entered.
                  </td>
                </tr>
              ) : (
                subjects.map((subject) => (
                  <tr
                    key={`${subject.subjectId}-${subject.subLevelId}`}
                    className="border-t border-[#e5edf5]"
                  >
                    <td className="break-words px-4 py-3 text-[#1c4966]">{subject.subject}</td>
                    <td className="break-words px-4 py-3 text-[#1c4966]">{subject.levelItem}</td>
                    <td className="px-4 py-3 text-[#1c4966]">{formatPoundRate(subject.inPerson)}</td>
                    <td className="px-4 py-3 text-[#1c4966]">{formatPoundRate(subject.online)}</td>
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
