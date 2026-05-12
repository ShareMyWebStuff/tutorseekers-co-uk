import "server-only";

import { query, type DbRow } from "@acme/db";

import {
  type ProfileOverviewFormValues
} from "@/lib/member/profile-overview-schema";

type ProfileOverviewRow = DbRow & {
  userId: number | string | null;
  profileTitle: string | null;
  profileTitleError: string | null;
  title: number | string | null;
  firstname: string | null;
  lastname: string | null;
  preferredName: string | null;
  phone: string | null;
  mobile: string | null;
  address1: string | null;
  address2: string | null;
  town: string | null;
  county: string | null;
  postcode: string | null;
  countryId: number | string | null;
  searchLocationId: number | string | null;
  location: string | null;
  tutorsHome: number | string | null;
  tutorTravels: number | string | null;
  tutorOnline: number | string | null;
  teacher: number | string | null;
  student: number | string | null;
  degree: number | string | null;
  dbs: number | string | null;
  dbsVerified: number | string | null;
};

type CountryRow = DbRow & {
  countryId: number | string | null;
  ctryCode: string | null;
  country: string | null;
};

export type ProfileOverviewCountryOption = {
  countryId: number;
  ctryCode: string;
  country: string;
};

export type ProfileOverviewData = {
  values: ProfileOverviewFormValues;
  profileTitleError: string | null;
  searchLocation: string | null;
  countryOptions: ProfileOverviewCountryOption[];
};

function toTrimmedText(value: unknown): string {
  if (typeof value !== "string") {
    return "";
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : "";
}

function toNullableTrimmedText(value: unknown): string | null {
  const trimmed = toTrimmedText(value);
  return trimmed.length > 0 ? trimmed : null;
}

function toPositiveInteger(value: unknown): number | null {
  if (typeof value === "number" && Number.isInteger(value) && value > 0) {
    return value;
  }

  if (typeof value === "string" && /^\d+$/.test(value.trim())) {
    const parsed = Number.parseInt(value.trim(), 10);
    if (Number.isInteger(parsed) && parsed > 0) {
      return parsed;
    }
  }

  return null;
}

function toSelectValue(
  value: unknown,
  allowedValues: readonly string[],
  fallbackValue: string
): string {
  const textValue =
    typeof value === "string"
      ? value.trim()
      : typeof value === "number" && Number.isFinite(value)
        ? String(value)
        : "";

  return allowedValues.includes(textValue) ? textValue : fallbackValue;
}

async function getCountryOptions(): Promise<ProfileOverviewCountryOption[]> {
  const rows = await query<CountryRow>(
    `
      SELECT countryId, ctryCode, country
      FROM geo_countries
      ORDER BY country ASC
    `
  );

  const options: ProfileOverviewCountryOption[] = [];
  for (const row of rows) {
    const countryId = toPositiveInteger(row.countryId);
    const ctryCode = toTrimmedText(row.ctryCode).toUpperCase();
    const country = toTrimmedText(row.country);
    if (!countryId || ctryCode.length === 0 || country.length === 0) {
      continue;
    }

    options.push({
      countryId,
      ctryCode,
      country
    });
  }

  return options;
}

export async function getProfileOverviewData(userId: number): Promise<ProfileOverviewData | null> {
  const [countryOptions, rows] = await Promise.all([
    getCountryOptions(),
    query<ProfileOverviewRow>(
      `
        SELECT
          ud.userId,
          COALESCE(uptn.profileTitleNew, udu.profileTitle, ud.profileTitle) AS profileTitle,
          CASE
            WHEN uptn.userId IS NULL THEN NULL
            ELSE upte.profileTitleError
          END AS profileTitleError,
          ud.title,
          ud.firstname,
          ud.lastname,
          ud.preferredName,
          ud.phone,
          ud.mobile,
          ud.address1,
          ud.address2,
          ud.town,
          ud.county,
          ud.postcode,
          ud.countryId,
          ud.searchLocationId,
          l.location,
          ud.tutorsHome,
          ud.tutorTravels,
          ud.tutorOnline,
          ud.teacher,
          ud.student,
          ud.degree,
          ud.dbs,
          ud.dbsVerified
        FROM user_details ud
        LEFT JOIN user_profile_title_new uptn
          ON ud.userId = uptn.userId
        LEFT JOIN user_details_unverified udu
          ON ud.userId = udu.userId
        LEFT JOIN user_profile_title_error upte
          ON ud.userId = upte.userId
        LEFT JOIN geo_locations l
          ON ud.searchLocationId IS NOT NULL
         AND ud.searchLocationId = l.locationId
        WHERE ud.userId = ?
        LIMIT 1
      `,
      [userId]
    )
  ]);

  if (rows.length === 0) {
    return null;
  }

  const row = rows[0];
  const allowedCountryIds = new Set(countryOptions.map((option) => String(option.countryId)));

  const titleAllowedValues = ["0", "1", "2", "3", "4", "5", "6", "7"] as const;
  const yesNoAllowedValues = ["1", "2"] as const;
  const travelAllowedValues = ["0", "1", "3", "5", "7", "10", "99"] as const;

  const countryValue =
    typeof row.countryId === "number" || typeof row.countryId === "string"
      ? String(row.countryId).trim()
      : "0";

  const values: ProfileOverviewFormValues = {
    profileTitle: toTrimmedText(row.profileTitle),
    preferredName: toTrimmedText(row.preferredName),
    title: toSelectValue(row.title, titleAllowedValues, "0"),
    firstName: toTrimmedText(row.firstname),
    lastName: toTrimmedText(row.lastname),
    phone: toTrimmedText(row.phone),
    mobile: toTrimmedText(row.mobile),
    address1: toTrimmedText(row.address1),
    address2: toTrimmedText(row.address2),
    town: toTrimmedText(row.town),
    county: toTrimmedText(row.county),
    postcode: toTrimmedText(row.postcode),
    countryId: allowedCountryIds.has(countryValue) ? countryValue : "0",
    tutorsHome: toSelectValue(row.tutorsHome, yesNoAllowedValues, "1"),
    tutorTravels: toSelectValue(row.tutorTravels, travelAllowedValues, "0"),
    tutorOnline: toSelectValue(row.tutorOnline, yesNoAllowedValues, "1"),
    teacher: toSelectValue(row.teacher, yesNoAllowedValues, "1"),
    student: toSelectValue(row.student, yesNoAllowedValues, "1"),
    degree: toSelectValue(row.degree, yesNoAllowedValues, "1")
  };

  return {
    values,
    profileTitleError: toNullableTrimmedText(row.profileTitleError),
    searchLocation: toNullableTrimmedText(row.location),
    countryOptions
  };
}
