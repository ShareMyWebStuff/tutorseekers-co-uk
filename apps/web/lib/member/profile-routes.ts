export type MemberProfileSection =
  | "overview"
  | "about"
  | "availability"
  | "qualifications"
  | "subjects"
  | "languages";

export type MemberProfileMediaProfileSegment = "photo" | "video";
export type MemberProfileMediaAuthSegment =
  | "proof-of-id"
  | "proof-of-address"
  | "dbs"
  | "photo"
  | "references";
export type MemberVerificationMediaSegment = MemberProfileMediaAuthSegment;

function stringifyUserId(userId: number | string): string {
  return String(userId).trim();
}

export function parseMemberUserIdParam(rawUserId: string): number | null {
  if (!/^\d+$/.test(rawUserId)) {
    return null;
  }

  const parsedUserId = Number.parseInt(rawUserId, 10);
  return Number.isInteger(parsedUserId) && parsedUserId > 0 ? parsedUserId : null;
}

export function memberActivityCenterRoute(userId: number | string): string {
  return `/member/${encodeURIComponent(stringifyUserId(userId))}/activity-center`;
}

export function memberPersonalInfoRoute(userId: number | string): string {
  return `/member/${encodeURIComponent(stringifyUserId(userId))}/personal-info`;
}

export function memberVerificationRoute(userId: number | string): string {
  return `/member/${encodeURIComponent(stringifyUserId(userId))}/verification`;
}

export function memberVerificationReferencesRoute(userId: number | string): string {
  return `${memberVerificationRoute(userId)}/references`;
}

export function memberProfileRoute(userId: number | string): string {
  return `/member/${encodeURIComponent(stringifyUserId(userId))}/profile`;
}

export function memberProfileMediaOverviewRoute(userId: number | string): string {
  return `${memberProfileRoute(userId)}/media/overview`;
}

export function memberProfileExamsRoute(
  userId: number | string,
  certificateId?: number | string
): string {
  const baseRoute = `${memberProfileRoute(userId)}/exams`;
  if (certificateId === undefined || certificateId === null) {
    return baseRoute;
  }

  const searchParams = new URLSearchParams({
    certificateId: stringifyUserId(certificateId)
  });

  return `${baseRoute}?${searchParams.toString()}`;
}

export function memberProfileSectionRoute(
  userId: number | string,
  section: MemberProfileSection
): string {
  return `${memberProfileRoute(userId)}/${section}`;
}

export function memberProfileAvailabilityRoute(
  userId: number | string,
  options?: {
    returnTo?: string | null;
  }
): string {
  const baseRoute = memberProfileSectionRoute(userId, "availability");
  const returnTo = options?.returnTo?.trim();
  if (!returnTo) {
    return baseRoute;
  }

  const searchParams = new URLSearchParams({
    returnTo
  });

  return `${baseRoute}?${searchParams.toString()}`;
}

export function memberProfileHolidaysIllnessRoute(userId: number | string): string {
  return `${memberProfileRoute(userId)}/holidays-illness`;
}

export function memberScheduleRoute(options?: {
  view?: "day" | "week" | "month" | null;
  date?: string | null;
}): string {
  const baseRoute = "/member/schedule";
  const view = options?.view?.trim();
  const date = options?.date?.trim();

  if (!view && !date) {
    return baseRoute;
  }

  const searchParams = new URLSearchParams();

  if (view) {
    searchParams.set("view", view);
  }

  if (date) {
    searchParams.set("date", date);
  }

  const query = searchParams.toString();
  return query.length > 0 ? `${baseRoute}?${query}` : baseRoute;
}

export function memberMessagesRoute(threadId?: number | string): string {
  const baseRoute = "/member/messages";
  if (threadId === undefined || threadId === null) {
    return baseRoute;
  }

  const searchParams = new URLSearchParams({
    thread: stringifyUserId(threadId)
  });

  return `${baseRoute}?${searchParams.toString()}`;
}

export function memberRequestsRoute(): string {
  return "/member/requests";
}

export function memberPaymentsRoute(): string {
  return "/member/payments";
}

export function memberPaymentProviderRoute(): string {
  return "/member/payment-provider";
}

export function memberFinancesRoute(): string {
  return "/member/finances";
}

export function memberBankRoute(options?: {
  month?: string | null;
  fromDate?: string | null;
  toDate?: string | null;
}): string {
  const baseRoute = "/member/bank";
  const month = options?.month?.trim();
  const fromDate = options?.fromDate?.trim();
  const toDate = options?.toDate?.trim();

  const searchParams = new URLSearchParams();

  if (month) {
    searchParams.set("month", month);
  }

  if (fromDate) {
    searchParams.set("fromDate", fromDate);
  }

  if (toDate) {
    searchParams.set("toDate", toDate);
  }

  const query = searchParams.toString();
  return query.length > 0 ? `${baseRoute}?${query}` : baseRoute;
}

export function adminBusinessFeesRoute(): string {
  return "/admin/business/fees";
}

export function memberBookingRoute(
  bookingId: number | string,
  options?: {
    returnTo?: string | null;
  }
): string {
  const baseRoute = `/member/bookings/${encodeURIComponent(stringifyUserId(bookingId))}`;
  const returnTo = options?.returnTo?.trim();
  if (!returnTo) {
    return baseRoute;
  }

  const searchParams = new URLSearchParams({
    returnTo
  });

  return `${baseRoute}?${searchParams.toString()}`;
}

export function membersTutorBookingRoute(memberId: number | string): string {
  return `/members/${encodeURIComponent(stringifyUserId(memberId))}/book`;
}

export function membersTutorBookingOptionsRoute(memberId: number | string): string {
  return `/members/${encodeURIComponent(stringifyUserId(memberId))}/booking`;
}

export function membersTutorProfileRoute(memberId: number | string): string {
  return `/members/${encodeURIComponent(stringifyUserId(memberId))}`;
}

export function membersTutorMessageRoute(memberId: number | string): string {
  return `${membersTutorProfileRoute(memberId)}/message`;
}

export function membersTutorBlockBookingRoute(memberId: number | string): string {
  return `${membersTutorProfileRoute(memberId)}/block-booking`;
}

export function membersProfileMediaProfileViewRoute(
  memberId: number | string,
  mediaCat: MemberProfileMediaProfileSegment
): string {
  return `/members/${encodeURIComponent(stringifyUserId(memberId))}/profile/media/profile/${mediaCat}/view`;
}

export function membersProfileMediaProfileAddRoute(
  memberId: number | string,
  mediaCat: MemberProfileMediaProfileSegment
): string {
  return `/members/${encodeURIComponent(stringifyUserId(memberId))}/profile/media/profile/${mediaCat}/add`;
}

export function membersProfileMediaAuthViewRoute(
  memberId: number | string,
  mediaCat: MemberProfileMediaAuthSegment
): string {
  return `/members/${encodeURIComponent(stringifyUserId(memberId))}/profile/media/auth/${mediaCat}/view`;
}

export function membersProfileMediaAuthAddRoute(
  memberId: number | string,
  mediaCat: MemberProfileMediaAuthSegment
): string {
  return `/members/${encodeURIComponent(stringifyUserId(memberId))}/profile/media/auth/${mediaCat}/add`;
}

export function memberAuthMediaViewRoute(
  memberId: number | string,
  mediaCat: MemberVerificationMediaSegment
): string {
  return `/member/${encodeURIComponent(stringifyUserId(memberId))}/auth/media/${mediaCat}/view`;
}

export function memberAuthMediaAddRoute(
  memberId: number | string,
  mediaCat: MemberVerificationMediaSegment
): string {
  return `/member/${encodeURIComponent(stringifyUserId(memberId))}/auth/media/${mediaCat}/add`;
}

export function membersProfileMediaExamsViewRoute(memberId: number | string): string {
  return `/members/${encodeURIComponent(stringifyUserId(memberId))}/profile/media/exams/view`;
}
