import "server-only";

export const ACCOUNT_TYPE_ADMIN = "A";
export const ACCOUNT_TYPE_PARENT = "P";
export const ACCOUNT_TYPE_STUDENT = "S";
export const ACCOUNT_TYPE_TUTOR = "T";

export type MemberRoleFlags = {
  normalizedAccountType: string | null;
  isAdmin: boolean;
  isParent: boolean;
  isStudent: boolean;
  isParentOrStudent: boolean;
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
  const isParent = normalizedAccountType === ACCOUNT_TYPE_PARENT;
  const isStudent = normalizedAccountType === ACCOUNT_TYPE_STUDENT;

  // Public signup currently uses P/S/T. Admins are provisioned separately and use A.
  return {
    normalizedAccountType,
    isAdmin: normalizedAccountType === ACCOUNT_TYPE_ADMIN,
    isParent,
    isStudent,
    isParentOrStudent: isParent || isStudent,
    isTutor: normalizedAccountType === ACCOUNT_TYPE_TUTOR
  };
}

export function getMemberAccountTypeLabel(accountType: unknown): string {
  switch (normalizeAccountType(accountType)) {
    case ACCOUNT_TYPE_ADMIN:
      return "Admin";
    case ACCOUNT_TYPE_PARENT:
      return "Parent / Guardian";
    case ACCOUNT_TYPE_STUDENT:
      return "Student";
    case ACCOUNT_TYPE_TUTOR:
      return "Tutor";
    default:
      return "Member";
  }
}
