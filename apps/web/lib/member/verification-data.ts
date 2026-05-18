import "server-only";

import { query, type DbRow } from "@acme/db";

import { mediaCategory } from "@/lib/member/media-constants";
import {
  memberAuthMediaViewRoute,
  memberVerificationReferencesRoute
} from "@/lib/member/profile-routes";
import { getReferenceProgress, type ReferenceProgress } from "@/lib/member/reference-data";

type AuthMediaStatusRow = DbRow & {
  mediaCatId: number | string;
  status: string | null;
  verifiedBy: number | string | null;
  comment: string | null;
};

type AccountVerificationStatusRow = DbRow & {
  verified: number | boolean | string | null;
  idVerified: number | boolean | string | null;
  photoVerified: number | boolean | string | null;
  idPhotoVerified: number | boolean | string | null;
  addrVerified: number | boolean | string | null;
  dbsVerified: number | boolean | string | null;
  refsVerified: number | boolean | string | null;
};

type DbsCertificateStatusRow = DbRow & {
  status: string | null;
  rejection_reason: string | null;
};

export type VerificationStatusTone = "success" | "secondary" | "destructive" | "warning";
export type VerificationStatusKey = "not_started" | "pending" | "rejected" | "verified";

export type VerificationAction = {
  label: string;
  href: string;
  disabled: boolean;
};

export type VerificationItemSummary = {
  title: string;
  description: string;
  status: VerificationStatusKey;
  statusLabel: string;
  statusTone: VerificationStatusTone;
  note: string | null;
  action: VerificationAction;
};

export type VerificationCheckSummary = {
  status: VerificationStatusKey;
  statusLabel: string;
  statusTone: VerificationStatusTone;
  note: string | null;
};

export type MemberVerificationSummary = {
  authPhoto: VerificationItemSummary;
  proofOfId: VerificationItemSummary;
  idCheck: VerificationCheckSummary;
  address: VerificationItemSummary;
  dbs: VerificationItemSummary;
  references: VerificationItemSummary & {
    completedCount: number;
    requiredCount: number;
  };
  photoIdentityComplete: boolean;
  addressComplete: boolean;
  dbsComplete: boolean;
  referencesComplete: boolean;
  accountVerified: boolean;
  coreVerificationComplete: boolean;
  overallVerificationComplete: boolean;
};

function toPositiveInteger(value: unknown): number | null {
  if (typeof value === "number" && Number.isInteger(value) && value > 0) {
    return value;
  }

  if (typeof value === "string" && /^\d+$/.test(value.trim())) {
    const parsed = Number.parseInt(value.trim(), 10);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
  }

  return null;
}

function toBoolean(value: unknown): boolean {
  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "number") {
    return value !== 0;
  }

  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    return normalized === "1" || normalized === "true" || normalized === "y" || normalized === "yes";
  }

  return false;
}

function toNullableTrimmedString(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function getRowsForCategory(rows: AuthMediaStatusRow[], mediaCatId: number): AuthMediaStatusRow[] {
  return rows.filter((row) => toPositiveInteger(row.mediaCatId) === mediaCatId);
}

function summarizeMediaCategory(
  rows: AuthMediaStatusRow[],
  href: string,
  isVerified: boolean
): Pick<VerificationItemSummary, "status" | "statusLabel" | "statusTone" | "note" | "action"> {
  const hasRejected = rows.some((row) => {
    const status = row.status?.trim().toUpperCase() ?? "";
    return status === "E" || status === "R";
  });
  const rejectedRow = rows.find((row) => {
    const status = row.status?.trim().toUpperCase() ?? "";
    return status === "E" || status === "R";
  });
  const hasPending = rows.some((row) => {
    const status = row.status?.trim().toUpperCase() ?? "";
    return status === "U" || status === "P";
  });
  const hasVerified = rows.some((row) => {
    const status = row.status?.trim().toUpperCase() ?? "";
    return status === "V" || toPositiveInteger(row.verifiedBy) !== null;
  });

  if (hasPending) {
    return {
      status: "pending",
      statusLabel: "Pending review",
      statusTone: "secondary",
      note: "Your latest upload is waiting for review.",
      action: {
        label: "Change",
        href,
        disabled: false
      }
    };
  }

  if (isVerified) {
    return {
      status: "verified",
      statusLabel: "Verified",
      statusTone: "success",
      note: "This requirement has been approved.",
      action: {
        label: "Verified",
        href,
        disabled: true
      }
    };
  }

  if (hasRejected) {
    return {
      status: "rejected",
      statusLabel: "Changes requested",
      statusTone: "warning",
      note: toNullableTrimmedString(rejectedRow?.comment) ?? "Please review the rejection notes and re-submit.",
      action: {
        label: "Resolve",
        href,
        disabled: false
      }
    };
  }

  if (hasVerified) {
    return {
      status: "verified",
      statusLabel: "Verified",
      statusTone: "success",
      note: "This requirement has been approved.",
      action: {
        label: "Verified",
        href,
        disabled: true
      }
    };
  }

  return {
    status: "not_started",
    statusLabel: "Not started",
    statusTone: "secondary",
    note: "Nothing has been uploaded yet.",
    action: {
      label: "Upload",
      href,
      disabled: false
    }
  };
}

function summarizeIdCheck(
  accountStatus: AccountVerificationStatusRow | null,
  authPhoto: VerificationItemSummary,
  proofOfId: VerificationItemSummary
): VerificationCheckSummary {
  const individualChecksVerified =
    authPhoto.status === "verified" && proofOfId.status === "verified";
  const idCheckVerified =
    toBoolean(accountStatus?.idPhotoVerified) && individualChecksVerified;

  if (idCheckVerified) {
    return {
      status: "verified",
      statusLabel: "Verified",
      statusTone: "success",
      note: "Your identity photo match has been completed."
    };
  }

  if (individualChecksVerified) {
    return {
      status: "pending",
      statusLabel: "With admin",
      statusTone: "secondary",
      note: "Your uploaded photo and proof of ID are verified and waiting for the final comparison check."
    };
  }

  return {
    status: "not_started",
    statusLabel: "Not started",
    statusTone: "secondary",
    note: "Upload both your authentication photo and photo ID to complete this check."
  };
}

function summarizeReferences(
  userId: number,
  progress: ReferenceProgress,
  refsVerified: boolean
): MemberVerificationSummary["references"] {
  const href = memberVerificationReferencesRoute(userId);

  if (refsVerified || progress.hasEnoughResponses) {
    return {
      title: "References",
      description:
        "We ask for two professional or trusted referees so families can feel confident in who they are booking.",
      status: "verified",
      statusLabel: `${Math.max(progress.verifiedCount, progress.requiredCount)} of ${progress.requiredCount} verified`,
      statusTone: "success",
      note: "The required reference responses have been reviewed and approved.",
      completedCount: progress.completedCount,
      requiredCount: progress.requiredCount,
      action: {
        label: "Verified",
        href,
        disabled: true
      }
    };
  }

  if (progress.hasEnoughSubmittedResponses) {
    return {
      title: "References",
      description:
        "We ask for two professional or trusted referees so families can feel confident in who they are booking.",
      status: "pending",
      statusLabel: `${progress.completedCount} of ${progress.requiredCount} received`,
      statusTone: "secondary",
      note: "The required reference responses have been received and are waiting for review.",
      completedCount: progress.completedCount,
      requiredCount: progress.requiredCount,
      action: {
        label: "Manage",
        href,
        disabled: false
      }
    };
  }

  if (progress.rejectedCount > 0) {
    return {
      title: "References",
      description:
        "We ask for two professional or trusted referees so families can feel confident in who they are booking.",
      status: "rejected",
      statusLabel: `${progress.completedCount} of ${progress.requiredCount} received`,
      statusTone: "warning",
      note: "One or more reference requests need attention before your references can be completed.",
      completedCount: progress.completedCount,
      requiredCount: progress.requiredCount,
      action: {
        label: "Resolve",
        href,
        disabled: false
      }
    };
  }

  if (progress.requests.length > 0) {
    return {
      title: "References",
      description:
        "We ask for two professional or trusted referees so families can feel confident in who they are booking.",
      status: "pending",
      statusLabel: `${progress.completedCount} of ${progress.requiredCount} received`,
      statusTone: "secondary",
      note:
        progress.sentCount > 0
          ? "We are waiting for your referees to respond."
          : "Add and send your referee requests to continue.",
      completedCount: progress.completedCount,
      requiredCount: progress.requiredCount,
      action: {
        label: "Manage",
        href,
        disabled: false
      }
    };
  }

  return {
    title: "References",
    description:
      "We ask for two professional or trusted referees so families can feel confident in who they are booking.",
    status: "not_started",
    statusLabel: "Not started",
    statusTone: "secondary",
    note: "Add the details for two referees and send them a request.",
    completedCount: 0,
    requiredCount: progress.requiredCount,
    action: {
      label: "Request",
      href,
      disabled: false
    }
  };
}

export async function getMemberVerificationSummary(userId: number): Promise<MemberVerificationSummary> {
  const [authRows, accountRows, dbsCertificateRows, referenceProgress] = await Promise.all([
    query<AuthMediaStatusRow>(
      `
        SELECT ma.mediaCatId, ma.status, ma.verifiedBy, mar.comment
        FROM user_media_auth ma
        LEFT JOIN user_media_auth_rejection mar ON mar.mediaId = ma.mediaId
        WHERE ma.userId = ?
          AND ma.mediaCatId IN (?, ?, ?)
        ORDER BY ma.mediaId DESC
      `,
      [
        userId,
        mediaCategory.AUTH_PHOTO,
        mediaCategory.PROOF_OF_ID,
        mediaCategory.PROOF_OF_ADDRESS
      ]
    ),
    query<AccountVerificationStatusRow>(
      `
        SELECT verified, idVerified, photoVerified, idPhotoVerified, addrVerified, dbsVerified, refsVerified
        FROM user_account_verification_status
        WHERE userId = ?
        LIMIT 1
      `,
      [userId]
    ),
    query<DbsCertificateStatusRow>(
      `
        SELECT
          CASE
            WHEN status <> 'rejected'
              AND issue_date IS NOT NULL
              AND DATE_ADD(issue_date, INTERVAL 12 MONTH) < CURRENT_DATE
            THEN 'expired'
            ELSE status
          END AS status,
          rejection_reason
        FROM tutor_dbs_certificates
        WHERE tutor_id = ?
        ORDER BY issue_date DESC, id DESC
        LIMIT 1
      `,
      [userId]
    ),
    getReferenceProgress(userId)
  ]);

  const accountRow = accountRows[0] ?? null;

  const authPhotoBase = summarizeMediaCategory(
    getRowsForCategory(authRows, mediaCategory.AUTH_PHOTO),
    memberAuthMediaViewRoute(userId, "photo"),
    toBoolean(accountRow?.photoVerified)
  );
  const proofOfIdBase = summarizeMediaCategory(
    getRowsForCategory(authRows, mediaCategory.PROOF_OF_ID),
    memberAuthMediaViewRoute(userId, "proof-of-id"),
    toBoolean(accountRow?.idVerified)
  );
  const addressBase = summarizeMediaCategory(
    getRowsForCategory(authRows, mediaCategory.PROOF_OF_ADDRESS),
    memberAuthMediaViewRoute(userId, "proof-of-address"),
    toBoolean(accountRow?.addrVerified)
  );
  const latestDbs = dbsCertificateRows[0] ?? null;
  const dbsBase = latestDbs
    ? {
        status:
          latestDbs.status === "approved"
            ? "verified"
            : latestDbs.status === "rejected"
              ? "rejected"
              : "pending",
        statusLabel:
          latestDbs.status === "approved"
            ? "Verified"
            : latestDbs.status === "rejected"
              ? "Changes requested"
              : latestDbs.status === "expired"
                ? "Expired"
                : "Pending review",
        statusTone:
          latestDbs.status === "approved"
            ? "success"
            : latestDbs.status === "rejected"
              ? "destructive"
              : "warning",
        note:
          latestDbs.status === "rejected"
            ? toNullableTrimmedString(latestDbs.rejection_reason)
            : null,
        action: {
          label: latestDbs.status === "rejected" || latestDbs.status === "expired" ? "Update" : "View",
          href: memberAuthMediaViewRoute(userId, "dbs"),
          disabled: false
        }
      } satisfies Pick<VerificationItemSummary, "status" | "statusLabel" | "statusTone" | "note" | "action">
    : summarizeMediaCategory([], memberAuthMediaViewRoute(userId, "dbs"), toBoolean(accountRow?.dbsVerified));

  const authPhoto: VerificationItemSummary = {
    title: "Upload Photo",
    description:
      "Add a recent authentication photo so we can compare it with your ID documents.",
    ...authPhotoBase
  };

  const proofOfId: VerificationItemSummary = {
    title: "Upload Proof of ID",
    description:
      "Upload a passport or driving licence so we can confirm that you are who you say you are.",
    ...proofOfIdBase
  };

  const address: VerificationItemSummary = {
    title: "Upload Address Document",
    description:
      "Upload an accepted document that confirms your current address.",
    ...addressBase
  };

  const dbs: VerificationItemSummary = {
    title: "Upload DBS",
    description:
      "Upload your DBS certificate so the team can review and verify it.",
    ...dbsBase
  };

  const idCheck = summarizeIdCheck(accountRow, authPhoto, proofOfId);

  const references = summarizeReferences(userId, referenceProgress, toBoolean(accountRow?.refsVerified));

  const photoIdentityComplete = idCheck.status === "verified";
  const addressComplete =
    toBoolean(accountRow?.addrVerified) || address.status === "verified";
  const dbsComplete =
    toBoolean(accountRow?.dbsVerified) || dbs.status === "verified";
  const referencesComplete = references.status === "verified";
  const accountVerified = toBoolean(accountRow?.verified);
  const coreVerificationComplete =
    photoIdentityComplete && addressComplete && referencesComplete;
  const overallVerificationComplete = coreVerificationComplete && dbsComplete;

  return {
    authPhoto,
    proofOfId,
    idCheck,
    address,
    dbs,
    references,
    photoIdentityComplete,
    addressComplete,
    dbsComplete,
    referencesComplete,
    accountVerified,
    coreVerificationComplete,
    overallVerificationComplete
  };
}
