"use server";

import { revalidatePath } from "next/cache";
import type { ZodError } from "zod";

import {
  adminStripeFeeSettingsSchema,
  tutorFinanceExpenseSchema,
  tutorLessonCreditAssignmentSchema,
  tutorMiscellaneousReceiptSchema,
  tutorPaymentProductActiveSchema,
  tutorPaymentProductSchema
} from "@/lib/business/schema";
import {
  applyTutorLessonCreditToLesson,
  createCustomerCheckoutSession,
  createTutorStripeConnectOnboardingUrl,
  markTutorMiscellaneousPaymentReceived,
  refreshTutorStripeProviderStatus,
  saveAdminStripeFees,
  saveTutorFinanceExpense,
  saveTutorPaymentProduct,
  setTutorPaymentProductActive
} from "@/lib/business/service";
import { getMemberRoleFlags } from "@/lib/member/account-type";
import {
  adminBusinessFeesRoute,
  memberActivityCenterRoute,
  memberFinancesRoute,
  memberPaymentProviderRoute,
  memberPaymentsRoute
} from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

type BusinessActionResult =
  | { ok: true; message: string }
  | { ok: false; message: string };

type CheckoutActionResult =
  | { ok: true; url: string }
  | { ok: false; message: string };

function getValidationMessage(error: ZodError, fallbackMessage: string): string {
  return error.issues[0]?.message ?? fallbackMessage;
}

async function requireSessionMember() {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    throw new Error("You must be signed in.");
  }

  return sessionMember;
}

async function requireAdminSession() {
  const sessionMember = await requireSessionMember();
  const roleFlags = getMemberRoleFlags(sessionMember.accountType);
  if (!roleFlags.isAdmin) {
    throw new Error("Admin access is required.");
  }

  return sessionMember;
}

async function requireTutorSession() {
  const sessionMember = await requireSessionMember();
  const roleFlags = getMemberRoleFlags(sessionMember.accountType);
  if (!roleFlags.isTutor) {
    throw new Error("Tutor access is required.");
  }

  return sessionMember;
}

async function requireParentOrStudentSession() {
  const sessionMember = await requireSessionMember();
  const roleFlags = getMemberRoleFlags(sessionMember.accountType);
  if (!roleFlags.isParentOrStudent) {
    throw new Error("Student or parent access is required.");
  }

  return sessionMember;
}

function refreshTutorBusinessSurfaces(userId: number) {
  revalidatePath(memberActivityCenterRoute(userId));
  revalidatePath(memberPaymentProviderRoute());
  revalidatePath(memberPaymentsRoute());
  revalidatePath(memberFinancesRoute());
}

export async function saveAdminStripeFeesForSession(
  input: unknown
): Promise<BusinessActionResult> {
  try {
    const sessionMember = await requireAdminSession();
    const parsed = adminStripeFeeSettingsSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        message: getValidationMessage(parsed.error, "Check the fee settings and try again.")
      };
    }

    await saveAdminStripeFees({
      adminUserId: sessionMember.userId,
      lessonFixedFeeAmount: parsed.data.lessonFixedFeeAmount,
      lessonMinimumPaymentAmount: parsed.data.lessonMinimumPaymentAmount,
      miscellaneousFixedFeeAmount: parsed.data.miscellaneousFixedFeeAmount,
      miscellaneousMinimumPaymentAmount: parsed.data.miscellaneousMinimumPaymentAmount
    });

    revalidatePath(adminBusinessFeesRoute());
    revalidatePath(memberActivityCenterRoute(sessionMember.userId));
    return { ok: true, message: "Stripe fee settings saved." };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to save the Stripe fee settings."
    };
  }
}

export async function createTutorStripeConnectOnboardingLinkForSession(): Promise<CheckoutActionResult> {
  try {
    const sessionMember = await requireTutorSession();
    const url = await createTutorStripeConnectOnboardingUrl({
      tutorUserId: sessionMember.userId
    });

    refreshTutorBusinessSurfaces(sessionMember.userId);
    return { ok: true, url };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error ? error.message : "Unable to start Stripe Connect setup right now."
    };
  }
}

export async function refreshTutorStripeProviderForSession(): Promise<BusinessActionResult> {
  try {
    const sessionMember = await requireTutorSession();
    await refreshTutorStripeProviderStatus({ tutorUserId: sessionMember.userId });
    refreshTutorBusinessSurfaces(sessionMember.userId);
    return { ok: true, message: "Stripe status refreshed." };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error ? error.message : "Unable to refresh the Stripe status right now."
    };
  }
}

export async function saveTutorPaymentProductForSession(
  input: unknown
): Promise<BusinessActionResult> {
  try {
    const sessionMember = await requireTutorSession();
    const parsed = tutorPaymentProductSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        message: getValidationMessage(parsed.error, "Check the payment option and try again.")
      };
    }

    await saveTutorPaymentProduct({
      tutorUserId: sessionMember.userId,
      paymentProductId: parsed.data.paymentProductId,
      paymentType: parsed.data.paymentType,
      title: parsed.data.title,
      description: parsed.data.description,
      subjectId: parsed.data.subjectId,
      levelIds: parsed.data.levelIds,
      deliveryMode: parsed.data.deliveryMode ?? null,
      priceAmount: parsed.data.priceAmount,
      lessonCreditCount: parsed.data.lessonCreditCount,
      isActive: parsed.data.isActive
    });

    refreshTutorBusinessSurfaces(sessionMember.userId);
    return { ok: true, message: "Payment option saved." };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to save the payment option."
    };
  }
}

export async function setTutorPaymentProductActiveForSession(
  paymentProductId: number,
  input: unknown
): Promise<BusinessActionResult> {
  try {
    const sessionMember = await requireTutorSession();
    const parsed = tutorPaymentProductActiveSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        message: getValidationMessage(parsed.error, "Check the payment option status and try again.")
      };
    }

    await setTutorPaymentProductActive({
      tutorUserId: sessionMember.userId,
      paymentProductId,
      isActive: parsed.data.isActive
    });

    refreshTutorBusinessSurfaces(sessionMember.userId);
    return {
      ok: true,
      message: parsed.data.isActive ? "Payment option activated." : "Payment option hidden."
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to update the payment option."
    };
  }
}

export async function createCustomerCheckoutSessionForSession(
  productKey: string
): Promise<CheckoutActionResult> {
  try {
    const sessionMember = await requireParentOrStudentSession();
    const result = await createCustomerCheckoutSession({
      purchaserUserId: sessionMember.userId,
      productKey
    });

    revalidatePath(memberPaymentsRoute());
    return { ok: true, url: result.url };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to start checkout right now."
    };
  }
}

export async function saveTutorFinanceExpenseForSession(
  input: unknown
): Promise<BusinessActionResult> {
  try {
    const sessionMember = await requireTutorSession();
    const parsed = tutorFinanceExpenseSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        message: getValidationMessage(parsed.error, "Check the expense details and try again.")
      };
    }

    await saveTutorFinanceExpense({
      tutorUserId: sessionMember.userId,
      expenseCategory: parsed.data.expenseCategory,
      title: parsed.data.title,
      description: parsed.data.description,
      amount: parsed.data.amount,
      expenseDate: parsed.data.expenseDate,
      stockQuantity: parsed.data.stockQuantity,
      receiptBucket: parsed.data.receiptBucket,
      receiptKey: parsed.data.receiptKey,
      receiptFileName: parsed.data.receiptFileName
    });

    refreshTutorBusinessSurfaces(sessionMember.userId);
    return { ok: true, message: "Expense saved." };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to save the expense."
    };
  }
}

export async function applyTutorLessonCreditToLessonForSession(
  input: unknown
): Promise<BusinessActionResult> {
  try {
    const sessionMember = await requireTutorSession();
    const parsed = tutorLessonCreditAssignmentSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        message: getValidationMessage(parsed.error, "Check the lesson and try again.")
      };
    }

    await applyTutorLessonCreditToLesson({
      tutorUserId: sessionMember.userId,
      lessonBookingId: parsed.data.lessonBookingId
    });

    refreshTutorBusinessSurfaces(sessionMember.userId);
    return { ok: true, message: "Prepaid lesson applied." };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to apply the prepaid lesson."
    };
  }
}

export async function markTutorMiscellaneousPaymentReceivedForSession(
  input: unknown
): Promise<BusinessActionResult> {
  try {
    const sessionMember = await requireTutorSession();
    const parsed = tutorMiscellaneousReceiptSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        message: getValidationMessage(parsed.error, "Check the payment and try again.")
      };
    }

    await markTutorMiscellaneousPaymentReceived({
      tutorUserId: sessionMember.userId,
      paymentOrderId: parsed.data.paymentOrderId
    });

    refreshTutorBusinessSurfaces(sessionMember.userId);
    return { ok: true, message: "Miscellaneous payment marked as received." };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error
          ? error.message
          : "Unable to mark the miscellaneous payment as received."
    };
  }
}
