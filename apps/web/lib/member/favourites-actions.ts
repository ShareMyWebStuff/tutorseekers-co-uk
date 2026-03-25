"use server";

import { revalidatePath } from "next/cache";

import {
  addTutorFavouriteForUser,
  isTutorFavouritedByUser,
  isTutorUser,
  removeTutorFavouriteForUser
} from "@/lib/member/favourites-service";
import { membersTutorProfileRoute } from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

type ToggleTutorFavouriteResult =
  | { ok: true; isFavourite: boolean }
  | { ok: false; message: string };

function revalidateFavouritePaths(tutorUserId: number): void {
  revalidatePath("/member/favourites");
  revalidatePath("/tutor-search");
  revalidatePath(membersTutorProfileRoute(tutorUserId));
}

export async function toggleTutorFavouriteForSession(
  tutorUserId: number
): Promise<ToggleTutorFavouriteResult> {
  try {
    if (!Number.isInteger(tutorUserId) || tutorUserId <= 0) {
      return {
        ok: false,
        message: "Tutor record could not be found."
      };
    }

    const sessionMember = await getSessionMemberContext();
    if (!sessionMember) {
      return {
        ok: false,
        message: "You must be signed in to save favourites."
      };
    }

    if (sessionMember.userId === tutorUserId) {
      return {
        ok: false,
        message: "You cannot favourite your own tutor profile."
      };
    }

    if (!(await isTutorUser(tutorUserId))) {
      return {
        ok: false,
        message: "Tutor record could not be found."
      };
    }

    const isCurrentlyFavourite = await isTutorFavouritedByUser(
      sessionMember.userId,
      tutorUserId
    );

    if (isCurrentlyFavourite) {
      await removeTutorFavouriteForUser(sessionMember.userId, tutorUserId);
      revalidateFavouritePaths(tutorUserId);

      return {
        ok: true,
        isFavourite: false
      };
    }

    await addTutorFavouriteForUser(sessionMember.userId, tutorUserId);
    revalidateFavouritePaths(tutorUserId);

    return {
      ok: true,
      isFavourite: true
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to update favourites."
    };
  }
}
