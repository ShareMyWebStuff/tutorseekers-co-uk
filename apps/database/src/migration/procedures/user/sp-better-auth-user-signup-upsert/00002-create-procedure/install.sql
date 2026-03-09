/*
PROCEDURE : sp_better_auth_user_signup_upsert

DESCRIPTION:
    Recreates procedure with explicit collation handling for LIKE checks
    against geo_locations to avoid mixed-collation runtime errors.
    Also initializes seed-style account support rows with false/default values.
*/
DROP PROCEDURE IF EXISTS `sp_better_auth_user_signup_upsert`;

CREATE PROCEDURE sp_better_auth_user_signup_upsert
(
    IN v_user_id                INT UNSIGNED,
    IN p_title                  TINYINT UNSIGNED,
    IN p_firstname              VARCHAR(50),
    IN p_lastname               VARCHAR(50),
    IN p_preferred_name         VARCHAR(50),
    IN p_gender                 TINYINT UNSIGNED,
    IN p_address1               VARCHAR(80),
    IN p_address2               VARCHAR(80),
    IN p_town                   VARCHAR(80),
    IN p_county                 VARCHAR(80),
    IN p_postcode               VARCHAR(11),
    IN p_country_id             INT UNSIGNED,
    IN p_read_safeguarding      TINYINT UNSIGNED,
    IN p_over_18                TINYINT UNSIGNED,
    IN p_right_to_work          TINYINT UNSIGNED,
    IN p_only_account           TINYINT UNSIGNED,
    IN p_agree_terms            TINYINT UNSIGNED
)
BEGIN
    DECLARE v_location_id       INT UNSIGNED DEFAULT 0;
    DECLARE v_postcode_lookup   VARCHAR(32) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL;
    DECLARE v_town_lookup       VARCHAR(80) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    SET v_postcode_lookup = NULLIF(REPLACE(TRIM(IFNULL(p_postcode, "")), " ", ""), "");
    SET v_town_lookup = NULLIF(TRIM(IFNULL(p_town, "")), "");

    IF (v_postcode_lookup IS NOT NULL) THEN
        SELECT  locationId
        INTO    v_location_id
        FROM    geo_locations
        WHERE   location COLLATE utf8mb4_unicode_ci LIKE v_postcode_lookup COLLATE utf8mb4_unicode_ci
        ORDER BY locationId ASC
        LIMIT 1;
    END IF;

    IF (IFNULL(v_location_id, 0) = 0 AND v_postcode_lookup IS NOT NULL AND v_town_lookup IS NOT NULL) THEN
        SELECT  locationId
        INTO    v_location_id
        FROM    geo_locations
        WHERE   location COLLATE utf8mb4_unicode_ci LIKE CONCAT(v_postcode_lookup, "%", v_town_lookup, "%") COLLATE utf8mb4_unicode_ci
        ORDER BY locationId ASC
        LIMIT 1;
    END IF;

    IF (IFNULL(v_location_id, 0) = 0 AND v_town_lookup IS NOT NULL) THEN
        SELECT  locationId
        INTO    v_location_id
        FROM    geo_locations
        WHERE   location COLLATE utf8mb4_unicode_ci LIKE v_town_lookup COLLATE utf8mb4_unicode_ci
        ORDER BY locationId ASC
        LIMIT 1;
    END IF;

    SET v_location_id = IFNULL(v_location_id, 0);

    START TRANSACTION;

    INSERT INTO user_details (
        userId,
        title,
        firstname,
        lastname,
        preferredName,
        gender,
        address1,
        address2,
        town,
        county,
        postcode,
        countryId,
        searchLocationId,
        readSafeguarding,
        over18,
        rightToWork,
        onlyAccount,
        agreeTerms
    ) VALUES (
        v_user_id,
        p_title,
        p_firstname,
        p_lastname,
        p_preferred_name,
        p_gender,
        p_address1,
        p_address2,
        p_town,
        p_county,
        p_postcode,
        p_country_id,
        v_location_id,
        p_read_safeguarding,
        p_over_18,
        p_right_to_work,
        p_only_account,
        p_agree_terms
    )
    ON DUPLICATE KEY UPDATE
        title = VALUES(title),
        firstname = VALUES(firstname),
        lastname = VALUES(lastname),
        preferredName = VALUES(preferredName),
        gender = VALUES(gender),
        address1 = VALUES(address1),
        address2 = VALUES(address2),
        town = VALUES(town),
        county = VALUES(county),
        postcode = VALUES(postcode),
        countryId = VALUES(countryId),
        searchLocationId = VALUES(searchLocationId),
        readSafeguarding = VALUES(readSafeguarding),
        over18 = VALUES(over18),
        rightToWork = VALUES(rightToWork),
        onlyAccount = VALUES(onlyAccount),
        agreeTerms = VALUES(agreeTerms);

    DELETE FROM messages_unseen WHERE user_grp_id = v_user_id AND user_acc = true;
    INSERT INTO messages_unseen (
        user_grp_id, user_acc, no_messages, no_profile_visits, no_favourites, reload_profile
    ) VALUES (
        v_user_id, true, 0, 0, 0, false
    );

    DELETE FROM user_verifications WHERE userId = v_user_id;
    INSERT INTO user_verifications (
        userId, outstanding, profilePhoto, profileVideo, photo_vs_photo_id, photo, photoId,
        addressId, dbs, reference, groupName, addSubject, profileTitle, about, qualCert
    ) VALUES (
        v_user_id, false, false, false, false, false, false, false, false, false, false, false, false, false, false
    );

    INSERT INTO user_account_verification_status (
        userId,
        validatedMobile,
        verified,
        idVerified,
        photoVerified,
        idPhotoVerified,
        addrVerified,
        dbsVerified,
        refsVerified
    ) VALUES (
        v_user_id,
        false,
        false,
        false,
        false,
        false,
        false,
        false,
        false
    )
    ON DUPLICATE KEY UPDATE
        userId = VALUES(userId);

    COMMIT;
END
