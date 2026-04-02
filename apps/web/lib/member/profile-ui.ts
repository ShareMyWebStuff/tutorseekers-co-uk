export enum AccountType {
  Tutor = "tutor",
  Student = "student",
  Guardian = "guardian",
  Other = "other"
}

export type ProfileSectionVisibility = {
  showAbout: boolean;
  showQualifications: boolean;
  showSubjects: boolean;
  showLanguages: boolean;
  showReviews: boolean;
};

const PROFILE_SECTION_VISIBILITY: Record<AccountType, ProfileSectionVisibility> = {
  [AccountType.Tutor]: {
    showAbout: true,
    showQualifications: true,
    showSubjects: true,
    showLanguages: true,
    showReviews: true
  },
  [AccountType.Student]: {
    showAbout: true,
    showQualifications: false,
    showSubjects: false,
    showLanguages: true,
    showReviews: false
  },
  [AccountType.Guardian]: {
    showAbout: true,
    showQualifications: false,
    showSubjects: false,
    showLanguages: false,
    showReviews: false
  },
  [AccountType.Other]: {
    showAbout: true,
    showQualifications: false,
    showSubjects: false,
    showLanguages: false,
    showReviews: false
  }
};

export type ProfileHeaderStat = {
  label: string;
  value: string;
};

export type ProfileQualification = {
  institution: string;
  level: string;
  year: string;
  status: string;
};

export type ProfileSubject = {
  subject: string;
  level: string;
  inPersonRate: string;
  onlineRate: string;
};

export type ProfileLanguage = {
  language: string;
  spokenLevel: string;
  writtenLevel: string;
  native: string;
};

export type ProfileReview = {
  reviewer: string;
  date: string;
  rating: number;
  comment: string;
};

export type MockMemberProfileData = {
  userId: number;
  name: string;
  statusText: string;
  accountType: AccountType;
  rating: number;
  reviewCount: number;
  headerStats: ProfileHeaderStat[];
  aboutText: string | null;
  qualifications: ProfileQualification[];
  subjects: ProfileSubject[];
  languages: ProfileLanguage[];
  reviews: ProfileReview[];
};

const DEFAULT_ACCOUNT_TYPE = AccountType.Tutor;

export function parseAccountType(
  rawAccountType: string | string[] | undefined
): AccountType {
  const rawValue = Array.isArray(rawAccountType) ? rawAccountType[0] : rawAccountType;
  const normalized = rawValue?.trim().toLowerCase();

  switch (normalized) {
    case "t":
    case "tutor":
      return AccountType.Tutor;
    case "s":
    case "student":
      return AccountType.Student;
    case "p":
    case "g":
    case "guardian":
    case "parent":
      return AccountType.Guardian;
    case "o":
    case "other":
      return AccountType.Other;
    default:
      return DEFAULT_ACCOUNT_TYPE;
  }
}

export function getProfileSectionVisibility(
  accountType: AccountType
): ProfileSectionVisibility {
  return PROFILE_SECTION_VISIBILITY[accountType];
}

export function getMockMemberProfileData(
  userId: number,
  accountType: AccountType
): MockMemberProfileData {
  return {
    userId,
    name: "Alex Carter",
    statusText: "Working",
    accountType,
    rating: 4.8,
    reviewCount: 0,
    headerStats: [
      { label: "Joined", value: "Nov 2025" },
      { label: "Replies", value: "12" },
      { label: "Reply %", value: "92%" },
      { label: "Last online", value: "2 hours ago" },
      { label: "Degree", value: "Yes" },
      { label: "DBS", value: "Yes" },
      { label: "DBS Verified", value: "Pending" }
    ],
    aboutText: null,
    qualifications: [],
    subjects: [],
    languages: [],
    reviews: []
  };
}
