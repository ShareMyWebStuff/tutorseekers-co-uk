"use server";

import { getMemberRoleFlags } from "@/lib/member/account-type";
import { getSessionMemberContext } from "@/lib/member/session-member";
import {
  createDbsCertificateUploadRequest,
  type DbsCertificateUploadFileInput
} from "@/lib/member/dbs-certificate-service";

async function requireTutorSessionMember(): Promise<{ userId: number }> {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    throw new Error("You must be signed in.");
  }

  const roleFlags = getMemberRoleFlags(sessionMember.accountType);
  if (!roleFlags.isTutor) {
    throw new Error("Tutor access is required.");
  }

  return { userId: sessionMember.userId };
}

export type DbsCertificateUploadMutationResult =
  | {
      ok: true;
      certificateId: number;
      files: Array<{
        fileId: number;
        uploadUrl: string;
        storageKey: string;
      }>;
    }
  | {
      ok: false;
      message: string;
    };

export async function dbsCertificateRequestUpload(input: {
  dbsNumber: string;
  issueDate?: string | null;
  files: DbsCertificateUploadFileInput[];
}): Promise<DbsCertificateUploadMutationResult> {
  try {
    const { userId } = await requireTutorSessionMember();
    const result = await createDbsCertificateUploadRequest({
      userId,
      dbsNumber: input.dbsNumber,
      issueDate: input.issueDate ?? null,
      files: input.files
    });

    return {
      ok: true,
      certificateId: result.certificateId,
      files: result.files
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to prepare DBS upload."
    };
  }
}
