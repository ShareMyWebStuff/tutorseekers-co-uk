import type { ReferenceRequestValues, ReferenceResponseValues } from "@/lib/member/reference-schema";

export type ReferenceRequestState = "draft" | "sent" | "completed" | "rejected";

export type MemberReferenceRequest = {
  referenceId: number;
  userId: number;
  title: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  relationship: string;
  status: string | null;
  state: ReferenceRequestState;
  lastSent: string | null;
  lastSentAt: string | null;
  sentCount: number;
  verifiedBy: number | null;
  rejectReason: string | null;
  hasResponse: boolean;
  isVerified: boolean;
};

export type ReferenceProgress = {
  requests: MemberReferenceRequest[];
  completedCount: number;
  verifiedCount: number;
  pendingReviewCount: number;
  sentCount: number;
  draftCount: number;
  rejectedCount: number;
  requiredCount: number;
  hasEnoughSubmittedResponses: boolean;
  hasEnoughResponses: boolean;
};

export type PublicReferenceRequestContext = {
  referenceId: number;
  userId: number;
  title: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  tutorDisplayName: string;
  hasResponse: boolean;
};

export type ReferenceRequestFieldErrors = Partial<Record<keyof ReferenceRequestValues, string>>;

export type ReferenceRequestMutationResult =
  | {
      ok: true;
      progress: ReferenceProgress;
      message?: string;
      savedReferenceId?: number;
    }
  | {
      ok: false;
      message: string;
      fieldErrors?: ReferenceRequestFieldErrors;
    };

export type ReferenceResponseFieldErrors = Partial<Record<keyof ReferenceResponseValues, string>>;

export type PublicReferenceResponseResult =
  | {
      ok: true;
      message: string;
    }
  | {
      ok: false;
      message: string;
      fieldErrors?: ReferenceResponseFieldErrors;
    };
