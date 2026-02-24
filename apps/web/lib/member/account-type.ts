import "server-only";

export const ACCOUNT_TYPE_ADMIN = "A";
export const ACCOUNT_TYPE_TUTOR = "T";

export type MemberRoleFlags = {
  normalizedAccountType: string | null;
  isAdmin: boolean;
  isTutor: boolean;
};

function normalizeAccountType(accountType: unknown): string | null {
  if (typeof accountType !== "string") {
    return null;
  }

  const normalized = accountType.trim().toUpperCase();
  return normalized.length > 0 ? normalized : null;
}

export function getMemberRoleFlags(accountType: unknown): MemberRoleFlags {
  const normalizedAccountType = normalizeAccountType(accountType);

  // Public signup currently uses P/S/T. Admins are provisioned separately and use A.
  return {
    normalizedAccountType,
    isAdmin: normalizedAccountType === ACCOUNT_TYPE_ADMIN,
    isTutor: normalizedAccountType === ACCOUNT_TYPE_TUTOR
  };
}
