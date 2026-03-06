import { strict as assert } from "node:assert";
import { test } from "node:test";

import { mediaCategory, mediaType } from "./media-constants";
import { buildMediaObjectKey } from "./media-storage-key";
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
