DROP PROCEDURE IF EXISTS `spSearchTutors`;

CREATE PROCEDURE `spSearchTutors`(
    IN p_viewer_user_id INT UNSIGNED,
    IN p_subject_id INT UNSIGNED,
    IN p_sub_level_id INT UNSIGNED,
    IN p_location VARCHAR(200),
    IN p_mode CHAR(1),
    IN p_min_rate DECIMAL(5, 2),
    IN p_max_rate DECIMAL(5, 2),
    IN p_availability CHAR(1),
    IN p_offset INT UNSIGNED,
    IN p_limit INT UNSIGNED
)
BEGIN
    DECLARE v_subject_id INT UNSIGNED DEFAULT IFNULL(p_subject_id, 0);
    DECLARE v_sub_level_id INT UNSIGNED DEFAULT IFNULL(p_sub_level_id, 0);
    DECLARE v_location VARCHAR(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULLIF(TRIM(IFNULL(p_location, "")), "");
    DECLARE v_location_lookup VARCHAR(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL;
    DECLARE v_location_id INT UNSIGNED DEFAULT NULL;
    DECLARE v_mode CHAR(1) DEFAULT IFNULL(NULLIF(UPPER(TRIM(IFNULL(p_mode, "A"))), ""), "A");
    DECLARE v_availability CHAR(1) DEFAULT IFNULL(NULLIF(UPPER(TRIM(IFNULL(p_availability, "A"))), ""), "A");
    DECLARE v_min_rate DECIMAL(5, 2) DEFAULT p_min_rate;
    DECLARE v_max_rate DECIMAL(5, 2) DEFAULT p_max_rate;
    DECLARE v_offset INT UNSIGNED DEFAULT IFNULL(p_offset, 0);
    DECLARE v_limit INT UNSIGNED DEFAULT IFNULL(p_limit, 20);
    DECLARE v_now DATETIME DEFAULT UTC_TIMESTAMP();
    DECLARE v_range_end DATETIME DEFAULT DATE_ADD(UTC_TIMESTAMP(), INTERVAL 14 DAY);

    SET v_limit = IF(v_limit = 0, 20, LEAST(v_limit, 100));

    IF v_mode NOT IN ("A", "O", "P") THEN
        SET v_mode = "A";
    END IF;

    IF v_availability NOT IN ("A", "G", "Y", "R") THEN
        SET v_availability = "A";
    END IF;

    IF v_location IS NOT NULL THEN
        SET v_location_lookup = REPLACE(v_location, " ", "");

        SELECT gl.locationId
        INTO v_location_id
        FROM geo_locations gl
        WHERE gl.location COLLATE utf8mb4_unicode_ci LIKE CONCAT(v_location, "%") COLLATE utf8mb4_unicode_ci
           OR REPLACE(gl.location, " ", "") COLLATE utf8mb4_unicode_ci LIKE CONCAT(v_location_lookup, "%") COLLATE utf8mb4_unicode_ci
        ORDER BY
            CASE
                WHEN REPLACE(gl.location, " ", "") COLLATE utf8mb4_unicode_ci = v_location_lookup COLLATE utf8mb4_unicode_ci THEN 0
                ELSE 1
            END,
            gl.locationId ASC
        LIMIT 1;
    END IF;

    DROP TEMPORARY TABLE IF EXISTS tmpTutorSearch;

    CREATE TEMPORARY TABLE tmpTutorSearch (
        userId INT UNSIGNED NOT NULL,
        preferredName VARCHAR(50) NOT NULL,
        profileTitle VARCHAR(200) NULL,
        town VARCHAR(80) NULL,
        county VARCHAR(80) NULL,
        postcode VARCHAR(11) NULL,
        searchLocation VARCHAR(200) NULL,
        avgRating DECIMAL(3, 2) NULL,
        noRatings SMALLINT UNSIGNED NULL,
        tutorsHome TINYINT UNSIGNED NULL,
        tutorTravels TINYINT UNSIGNED NULL,
        tutorOnline TINYINT UNSIGNED NULL,
        teacher TINYINT UNSIGNED NULL,
        degree TINYINT UNSIGNED NULL,
        dbsVerified TINYINT UNSIGNED NULL,
        lastOnlineMinutes INT NULL,
        minInPersonRate DECIMAL(5, 2) NULL,
        maxInPersonRate DECIMAL(5, 2) NULL,
        minOnlineRate DECIMAL(5, 2) NULL,
        maxOnlineRate DECIMAL(5, 2) NULL,
        availabilitySlotCount INT UNSIGNED NOT NULL DEFAULT 0,
        availabilityRank TINYINT UNSIGNED NOT NULL DEFAULT 0,
        photoMediaId INT UNSIGNED NULL,
        photoFileSuffix VARCHAR(5) NULL,
        PRIMARY KEY (userId)
    );

    INSERT INTO tmpTutorSearch (
        userId,
        preferredName,
        profileTitle,
        town,
        county,
        postcode,
        searchLocation,
        avgRating,
        noRatings,
        tutorsHome,
        tutorTravels,
        tutorOnline,
        teacher,
        degree,
        dbsVerified,
        lastOnlineMinutes,
        minInPersonRate,
        maxInPersonRate,
        minOnlineRate,
        maxOnlineRate,
        availabilitySlotCount,
        availabilityRank,
        photoMediaId,
        photoFileSuffix
    )
    SELECT
        u.userId,
        ud.preferredName,
        ud.profileTitle,
        ud.town,
        ud.county,
        ud.postcode,
        gl.location AS searchLocation,
        ud.avgRating,
        ud.noRatings,
        ud.tutorsHome,
        ud.tutorTravels,
        ud.tutorOnline,
        ud.teacher,
        ud.degree,
        ud.dbsVerified,
        TIMESTAMPDIFF(MINUTE, ud.lastOnline, v_now) AS lastOnlineMinutes,
        subject_rates.minInPersonRate,
        subject_rates.maxInPersonRate,
        subject_rates.minOnlineRate,
        subject_rates.maxOnlineRate,
        IFNULL(availability.availabilitySlotCount, 0) AS availabilitySlotCount,
        CASE
            WHEN IFNULL(availability.availabilitySlotCount, 0) >= 8 THEN 2
            WHEN IFNULL(availability.availabilitySlotCount, 0) >= 1 THEN 1
            ELSE 0
        END AS availabilityRank,
        photo.mediaId AS photoMediaId,
        photo.fileSuffix AS photoFileSuffix
    FROM (
        SELECT
            us.userId,
            MIN(us.inPerson) AS minInPersonRate,
            MAX(us.inPerson) AS maxInPersonRate,
            MIN(us.online) AS minOnlineRate,
            MAX(us.online) AS maxOnlineRate
        FROM user_subject us
        WHERE (v_subject_id = 0 OR us.subjectId = v_subject_id)
          AND (v_sub_level_id = 0 OR us.subLevelId = v_sub_level_id)
        GROUP BY us.userId
    ) subject_rates
    INNER JOIN `user` u
        ON u.userId = subject_rates.userId
       AND u.accountType = "T"
    INNER JOIN user_details ud
        ON ud.userId = subject_rates.userId
    LEFT JOIN geo_locations gl
        ON gl.locationId = ud.searchLocationId
    LEFT JOIN (
        SELECT
            slot.userId,
            COUNT(*) AS availabilitySlotCount
        FROM user_tutor_availability_slot slot
        WHERE slot.slotStatus = "A"
          AND slot.slotStartUtc >= v_now
          AND slot.slotStartUtc < v_range_end
        GROUP BY slot.userId
    ) availability
        ON availability.userId = subject_rates.userId
    LEFT JOIN user_media_profile photo
        ON photo.mediaId = ud.photoMediaId
       AND photo.userId = ud.userId
       AND photo.mediaCatId = 1
       AND photo.status = "A"
       AND photo.verifiedBy IS NOT NULL
    WHERE (
            v_mode = "A"
         OR (v_mode = "O" AND subject_rates.minOnlineRate IS NOT NULL)
         OR (v_mode = "P" AND subject_rates.minInPersonRate IS NOT NULL)
    )
      AND (
            v_min_rate IS NULL
         OR (
                (v_mode IN ("A", "P") AND subject_rates.maxInPersonRate IS NOT NULL AND subject_rates.maxInPersonRate >= v_min_rate)
             OR (v_mode IN ("A", "O") AND subject_rates.maxOnlineRate IS NOT NULL AND subject_rates.maxOnlineRate >= v_min_rate)
         )
    )
      AND (
            v_max_rate IS NULL
         OR (
                (v_mode IN ("A", "P") AND subject_rates.minInPersonRate IS NOT NULL AND subject_rates.minInPersonRate <= v_max_rate)
             OR (v_mode IN ("A", "O") AND subject_rates.minOnlineRate IS NOT NULL AND subject_rates.minOnlineRate <= v_max_rate)
         )
    )
      AND (
            v_availability = "A"
         OR (v_availability = "G" AND IFNULL(availability.availabilitySlotCount, 0) >= 8)
         OR (v_availability = "Y" AND IFNULL(availability.availabilitySlotCount, 0) BETWEEN 1 AND 7)
         OR (v_availability = "R" AND IFNULL(availability.availabilitySlotCount, 0) = 0)
    )
      AND (
            v_location IS NULL
         OR v_mode = "O"
         OR (
                (v_mode = "A" AND subject_rates.minOnlineRate IS NOT NULL)
             OR IFNULL(ud.searchLocationId, 0) = IFNULL(v_location_id, 0)
             OR REPLACE(IFNULL(ud.postcode, ""), " ", "") COLLATE utf8mb4_unicode_ci LIKE CONCAT(v_location_lookup, "%") COLLATE utf8mb4_unicode_ci
             OR IFNULL(ud.town, "") COLLATE utf8mb4_unicode_ci LIKE CONCAT(v_location, "%") COLLATE utf8mb4_unicode_ci
             OR IFNULL(ud.county, "") COLLATE utf8mb4_unicode_ci LIKE CONCAT(v_location, "%") COLLATE utf8mb4_unicode_ci
             OR IFNULL(gl.location, "") COLLATE utf8mb4_unicode_ci LIKE CONCAT(v_location, "%") COLLATE utf8mb4_unicode_ci
         )
    );

    SELECT COUNT(*) AS totalCount
    FROM tmpTutorSearch;

    SELECT
        userId,
        preferredName,
        profileTitle,
        town,
        county,
        postcode,
        searchLocation,
        avgRating,
        noRatings,
        tutorsHome,
        tutorTravels,
        tutorOnline,
        teacher,
        degree,
        dbsVerified,
        lastOnlineMinutes,
        minInPersonRate,
        maxInPersonRate,
        minOnlineRate,
        maxOnlineRate,
        availabilitySlotCount,
        CASE
            WHEN availabilityRank = 2 THEN "G"
            WHEN availabilityRank = 1 THEN "Y"
            ELSE "R"
        END AS availabilityStatusCode,
        photoMediaId,
        photoFileSuffix
    FROM tmpTutorSearch
    ORDER BY
        availabilityRank DESC,
        avgRating DESC,
        noRatings DESC,
        lastOnlineMinutes ASC,
        preferredName ASC
    LIMIT v_offset, v_limit;

    DROP TEMPORARY TABLE IF EXISTS tmpTutorSearch;
END
