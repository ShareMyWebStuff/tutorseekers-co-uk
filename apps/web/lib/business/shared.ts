export type StripeFeeScope = "lesson" | "miscellaneous";
export type BusinessAppEnvironment = "local" | "dev" | "stg" | "prd";
export type TutorPaymentProductType = "singleLesson" | "lessonBundle" | "miscellaneous";
export type TutorPaymentDeliveryMode = "inPerson" | "online" | "either" | "notApplicable";
export type TutorFinanceExpenseCategory = "stationery" | "travel" | "petrol" | "stock" | "other";

export function toStripeFeeScopeCode(value: StripeFeeScope): string {
  return value === "lesson" ? "L" : "M";
}

export function fromStripeFeeScopeCode(value: unknown): StripeFeeScope {
  const normalized = typeof value === "string" ? value.trim().toUpperCase() : "";
  return normalized === "L" ? "lesson" : "miscellaneous";
}

export function getStripeFeeScopeLabel(value: StripeFeeScope): string {
  return value === "lesson" ? "Stripe Fees for Lessons" : "Stripe Fees for Miscellaneous";
}

export function toTutorPaymentProductTypeCode(value: TutorPaymentProductType): string {
  switch (value) {
    case "lessonBundle":
      return "B";
    case "miscellaneous":
      return "M";
    default:
      return "L";
  }
}

export function fromTutorPaymentProductTypeCode(value: unknown): TutorPaymentProductType {
  const normalized = typeof value === "string" ? value.trim().toUpperCase() : "";
  if (normalized === "B") {
    return "lessonBundle";
  }

  if (normalized === "M") {
    return "miscellaneous";
  }

  return "singleLesson";
}

export function getTutorPaymentProductTypeLabel(value: TutorPaymentProductType): string {
  switch (value) {
    case "lessonBundle":
      return "Bulk lessons";
    case "miscellaneous":
      return "Miscellaneous";
    default:
      return "Single lesson";
  }
}

export function isLessonPaymentProductType(value: TutorPaymentProductType): boolean {
  return value === "singleLesson" || value === "lessonBundle";
}

export function toTutorPaymentDeliveryModeCode(value: TutorPaymentDeliveryMode | null): string | null {
  switch (value) {
    case "inPerson":
      return "I";
    case "online":
      return "O";
    case "either":
      return "B";
    case "notApplicable":
      return "N";
    default:
      return null;
  }
}

export function fromTutorPaymentDeliveryModeCode(
  value: unknown
): TutorPaymentDeliveryMode | null {
  const normalized = typeof value === "string" ? value.trim().toUpperCase() : "";
  if (normalized === "I") {
    return "inPerson";
  }

  if (normalized === "O") {
    return "online";
  }

  if (normalized === "B") {
    return "either";
  }

  if (normalized === "N") {
    return "notApplicable";
  }

  return null;
}

export function getTutorPaymentDeliveryModeLabel(
  value: TutorPaymentDeliveryMode | null
): string {
  switch (value) {
    case "inPerson":
      return "In person";
    case "online":
      return "Online";
    case "either":
      return "Online or in person";
    case "notApplicable":
      return "Not applicable";
    default:
      return "Not specified";
  }
}

export function toTutorFinanceExpenseCategoryCode(
  value: TutorFinanceExpenseCategory
): string {
  switch (value) {
    case "travel":
      return "T";
    case "petrol":
      return "P";
    case "stock":
      return "S";
    case "other":
      return "O";
    default:
      return "N";
  }
}

export function fromTutorFinanceExpenseCategoryCode(
  value: unknown
): TutorFinanceExpenseCategory {
  const normalized = typeof value === "string" ? value.trim().toUpperCase() : "";
  switch (normalized) {
    case "T":
      return "travel";
    case "P":
      return "petrol";
    case "S":
      return "stock";
    case "O":
      return "other";
    default:
      return "stationery";
  }
}

export function getTutorFinanceExpenseCategoryLabel(
  value: TutorFinanceExpenseCategory
): string {
  switch (value) {
    case "travel":
      return "Travel";
    case "petrol":
      return "Petrol";
    case "stock":
      return "Stock / inventory";
    case "other":
      return "Other";
    default:
      return "Stationery";
  }
}

export function getBusinessEnvironmentLabel(value: BusinessAppEnvironment): string {
  switch (value) {
    case "dev":
      return "Dev";
    case "stg":
      return "Staging";
    case "prd":
      return "Prod";
    default:
      return "Local";
  }
}

export function isSandboxEnvironment(value: BusinessAppEnvironment): boolean {
  return value !== "prd";
}

export function formatPounds(value: number): string {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2
  }).format(value);
}
