import "server-only";

import { revalidatePath, revalidateTag } from "next/cache";

import {
  membersTutorBlockBookingRoute,
  membersTutorBookingOptionsRoute,
  membersTutorBookingRoute,
  memberProfileExamsRoute,
  memberProfileRoute,
  memberProfileSectionRoute,
  membersTutorProfileRoute,
  type MemberProfileSection
} from "@/lib/member/profile-routes";

export function refreshTutorProfileSurfaces(
  userId: number,
  options: { sections?: MemberProfileSection[]; includeExams?: boolean; includeTutorSearch?: boolean } = {}
) {
  revalidatePath(memberProfileRoute(userId));
  revalidatePath(membersTutorProfileRoute(userId));
  revalidateTag(`public-profile:${userId}`, "max");
  revalidateTag(`public-tutor-profile:${userId}`, "max");

  for (const section of options.sections ?? []) {
    revalidatePath(memberProfileSectionRoute(userId, section));
  }

  if (options.includeExams) {
    revalidatePath(memberProfileExamsRoute(userId));
  }

  if (options.includeTutorSearch ?? true) {
    revalidatePath("/tutor-search");
    revalidateTag("tutor-search-public-data", "max");
  }
}

export function refreshTutorAvailabilitySurfaces(userId: number) {
  refreshTutorProfileSurfaces(userId, { sections: ["availability"] });
  revalidatePath(membersTutorBookingRoute(userId));
  revalidatePath(membersTutorBookingOptionsRoute(userId));
  revalidatePath(membersTutorBlockBookingRoute(userId));
  revalidateTag(`tutor-availability:${userId}`, "max");
}
