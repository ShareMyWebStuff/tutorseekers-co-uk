import "server-only";

import { redirect } from "next/navigation";

import { getMemberRoleFlags } from "@/lib/member/account-type";
import { mediaCategory } from "@/lib/member/media-constants";
import {
  memberActivityCenterRoute,
  memberVerificationRoute,
  parseMemberUserIdParam
} from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

async function requireTutorOwnedRouteAccess(
  rawMemberId: string,
  redirectPathForUser: (userId: number) => string
): Promise<{ userId: number }> {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    redirect("/");
  }

  const routeMemberId = parseMemberUserIdParam(rawMemberId);
  if (!routeMemberId || routeMemberId !== sessionMember.userId) {
    redirect(redirectPathForUser(sessionMember.userId));
  }

  const roleFlags = getMemberRoleFlags(sessionMember.accountType);
  if (!roleFlags.isTutor) {
    redirect(memberActivityCenterRoute(sessionMember.userId));
  }

  return { userId: sessionMember.userId };
}

export async function requireTutorMediaRouteAccess(rawMemberId: string): Promise<{ userId: number }> {
  return requireTutorOwnedRouteAccess(
    rawMemberId,
    (userId) => `/members/${userId}/profile/media/profile/photo/view`
  );
}

export async function requireProfileMediaRouteAccess(
  rawMemberId: string,
  mediaCatId: number
): Promise<{ userId: number }> {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    redirect("/");
  }

  const routeMemberId = parseMemberUserIdParam(rawMemberId);
  if (!routeMemberId || routeMemberId !== sessionMember.userId) {
    redirect(`/members/${sessionMember.userId}/profile/media/profile/photo/view`);
  }

  const roleFlags = getMemberRoleFlags(sessionMember.accountType);
  if (mediaCatId !== mediaCategory.PROFILE_PHOTO && !roleFlags.isTutor) {
    redirect(memberActivityCenterRoute(sessionMember.userId));
  }

  return { userId: sessionMember.userId };
}

export async function requireTutorVerificationRouteAccess(
  rawMemberId: string
): Promise<{ userId: number }> {
  return requireTutorOwnedRouteAccess(rawMemberId, memberVerificationRoute);
}
