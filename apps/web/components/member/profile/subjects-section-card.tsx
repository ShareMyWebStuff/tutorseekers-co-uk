import { SectionCard } from "@/components/member/profile/section-card";
import {
  formatPoundRate,
  type UserSubject
} from "@/lib/member/subject-shared";
import { memberProfileSectionRoute } from "@/lib/member/profile-routes";

type SubjectsSectionCardProps = {
  userId: number;
  subjects: UserSubject[];
};

export function SubjectsSectionCard({ userId, subjects }: SubjectsSectionCardProps) {
  return (
    <SectionCard
      title="Subjects Taught"
      actionLabel="Edit"
      actionHref={memberProfileSectionRoute(userId, "subjects")}
    >
      <div className="overflow-hidden rounded-lg border border-[#d4dce4]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-sm">
            <thead className="bg-[#eef4fa] text-left text-[#1c4966]">
              <tr>
                <th className="px-4 py-3 font-semibold">Subject</th>
                <th className="px-4 py-3 font-semibold">Level</th>
                <th className="px-4 py-3 font-semibold">In-Person</th>
                <th className="px-4 py-3 font-semibold">Online</th>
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
                    <td className="px-4 py-3 text-[#1c4966]">{subject.subject}</td>
                    <td className="px-4 py-3 text-[#1c4966]">{subject.levelItem}</td>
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
