export const SIGNUP_DRAFT_KEY = "ts_signup_draft_v1";
export const SIGNUP_DRAFT_VERSION = 1;

export const accountTypeOptions = [
  {
    value: "P",
    title: "Parent / Guardian",
    description: "I\'m a parent / guardian looking to find a tutor for my children."
  },
  {
    value: "S",
    title: "Student",
    description: "I\'m a student looking to find a tutor or work with a tutor I have found."
  },
  {
    value: "T",
    title: "Tutor",
    description: "I\'m a tutor looking to run my business, host courses, and/or connect with students."
  }
] as const;

export const titleOptions = [
  { value: "0", label: "Not Selected" },
  { value: "1", label: "Miss" },
  { value: "2", label: "Mrs" },
  { value: "3", label: "Ms" },
  { value: "4", label: "Mr" },
  { value: "5", label: "Mx" },
  { value: "6", label: "Dr" },
  { value: "7", label: "Prof" }
] as const;

export const genderOptions = [
  { value: "0", label: "Not Selected" },
  { value: "1", label: "Female" },
  { value: "2", label: "Male" },
  { value: "3", label: "Prefer not to say" }
] as const;