import { strict as assert } from "node:assert";
import { test } from "node:test";

import { mediaCategory, mediaType } from "./media-constants";
import { buildMediaObjectKey } from "./media-storage-key";
import {
  addDbsValidityPeriod,
  compareDbsCertificateDates,
  isDbsExpired,
  isPastDateOnly,
  isValidDbsNumber,
  sortDbsCertificatesLatestFirst,
  validateDbsCertificateInput
} from "./dbs-certificate-utils";
import {
  getOppositeDrivingLicencePair,
  isMediaTypeAllowedForCategory
} from "./media-validation";

test("buildMediaObjectKey uses new {mediaTypeId}_{mediaId} format", () => {
  const key = buildMediaObjectKey({
    mediaCatId: mediaCategory.PROFILE_PHOTO,
    userId: 123,
    mediaTypeId: mediaType.PROFILE_PHOTO,
    mediaId: 456,
    fileSuffix: "jpeg"
  });

  assert.equal(key, "photo/123/10_456.jpeg");
});

test("category/type mapping allows expected media types", () => {
  assert.equal(
    isMediaTypeAllowedForCategory(mediaCategory.PROOF_OF_ID, mediaType.ID_PASSPORT),
    true
  );
  assert.equal(
    isMediaTypeAllowedForCategory(mediaCategory.PROOF_OF_ID, mediaType.ADDR_UTILITY),
    false
  );
});

test("driving licence exclusivity maps to the opposite category/type", () => {
  assert.deepEqual(getOppositeDrivingLicencePair(mediaType.ID_DRIVING_LICENCE), {
    categoryId: mediaCategory.PROOF_OF_ADDRESS,
    mediaTypeId: mediaType.ADDR_DRIVING_LICENCE
  });
  assert.deepEqual(getOppositeDrivingLicencePair(mediaType.ADDR_DRIVING_LICENCE), {
    categoryId: mediaCategory.PROOF_OF_ID,
    mediaTypeId: mediaType.ID_DRIVING_LICENCE
  });
});

test("DBS validation requires a 12 digit number, issue date and files", () => {
  assert.equal(isValidDbsNumber("123456789012"), true);
  assert.equal(isValidDbsNumber("12345678901A"), false);
  assert.equal(
    validateDbsCertificateInput({
      dbsNumber: "",
      issueDate: "2026-01-01",
      fileCount: 1
    }),
    "DBS number is required."
  );
  assert.equal(
    validateDbsCertificateInput({
      dbsNumber: "123",
      issueDate: "2026-01-01",
      fileCount: 1
    }),
    "DBS Number must be exactly 12 digits."
  );
  assert.equal(
    validateDbsCertificateInput({
      dbsNumber: "123456789012",
      issueDate: "",
      fileCount: 1
    }),
    "Issue date is required."
  );
  assert.equal(
    validateDbsCertificateInput({
      dbsNumber: "123456789012",
      issueDate: "2020-01-01",
      fileCount: 0
    }),
    "Upload at least one DBS certificate file."
  );
});

test("DBS issue date must be before today", () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  const todayValue = `${year}-${month}-${day}`;

  assert.equal(isPastDateOnly(todayValue), false);
  assert.equal(
    validateDbsCertificateInput({
      dbsNumber: "123456789012",
      issueDate: todayValue,
      fileCount: 1
    }),
    "Issue date must be in the past."
  );
});

test("latest DBS certificate sorting uses issue date when there is no expiry date", () => {
  assert.equal(
    compareDbsCertificateDates(
      { issueDate: "2026-01-01", expiryDate: "2027-01-01" },
      { issueDate: "2026-02-01", expiryDate: "2028-01-01" }
    ) < 0,
    true
  );

  const sorted = sortDbsCertificatesLatestFirst([
    { id: 1, issueDate: "2026-01-01", expiryDate: null },
    { id: 2, issueDate: "2026-02-01", expiryDate: null },
    { id: 3, issueDate: "2028-01-01", expiryDate: null }
  ]);

  assert.deepEqual(
    sorted.map((item) => item.id),
    [3, 2, 1]
  );
});

test("DBS certificates are valid for 12 months from issue date", () => {
  assert.equal(addDbsValidityPeriod("2026-05-01"), "2027-05-01");
  assert.equal(isDbsExpired("2025-04-30", new Date("2026-05-01T00:00:00")), true);
  assert.equal(isDbsExpired("2025-05-01", new Date("2026-05-01T00:00:00")), false);
});
