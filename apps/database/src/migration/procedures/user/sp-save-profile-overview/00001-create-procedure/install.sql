/*
PROCEDURE : spSaveProfileOverview

DESCRIPTION:
  Recreates procedure with registration-style location fallback logic:
    1) location LIKE postcode
    2) location LIKE CONCAT(postcode, '%', town, '%')
    3) location LIKE town
  Removes dependency on sf_geo_location_nearest_location_id_get.
*/
DROP PROCEDURE IF EXISTS `spSaveProfileOverview`;

CREATE PROCEDURE `spSaveProfileOverview`
                (
                    IN  p_user_id                INT UNSIGNED,
                    IN  p_profile_title          VARCHAR(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
                    IN  p_preferred_name         VARCHAR(50),
                    IN  p_title                  CHAR(4),
                    IN  p_firstname              VARCHAR(50),
                    IN  p_lastname               VARCHAR(50),
                    IN  p_phone                  VARCHAR(20),
                    IN  p_mobile                 VARCHAR(20),
                    IN  p_address1               VARCHAR(80),
                    IN  p_address2               VARCHAR(80),
                    IN  p_town                   VARCHAR(80),
                    IN  p_county                 VARCHAR(80),
                    IN  p_postcode               VARCHAR(11),
                    IN  p_country                VARCHAR(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,

                    IN  p_tutors_home            TINYINT UNSIGNED,
                    IN  p_tutor_travels          TINYINT UNSIGNED,
                    IN  p_tutor_online           TINYINT UNSIGNED,

                    IN  p_teacher                TINYINT UNSIGNED,
                    IN  p_student                TINYINT UNSIGNED,

                    IN  p_degree                 TINYINT UNSIGNED

                )
BEGIN
    DECLARE v_success          BOOLEAN;
    DECLARE v_user_id          INTEGER UNSIGNED;
    DECLARE v_affected_rows    INTEGER UNSIGNED;
    DECLARE v_changed_rows     INTEGER UNSIGNED;
    DECLARE v_location_id      INTEGER UNSIGNED DEFAULT 0;
    DECLARE v_country_id       MEDIUMINT UNSIGNED;
    DECLARE v_country_found    BOOLEAN;
    DECLARE p_verified_by      BOOLEAN;
    DECLARE v_msg              VARCHAR(100);
    DECLARE v_postcode_lookup  VARCHAR(32) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL;
    DECLARE v_town_lookup      VARCHAR(80) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL;

    SET v_success = false;

    -- Check if country exists
    SELECT countryId
    INTO   v_country_id
    FROM   geo_countries
    WHERE  country COLLATE utf8mb4_unicode_ci = p_country COLLATE utf8mb4_unicode_ci
    LIMIT 1;

    IF (v_country_id IS NOT NULL) THEN

        SET v_country_found = true;

        SET v_postcode_lookup = NULLIF(REPLACE(TRIM(IFNULL(p_postcode, "")), " ", ""), "");
        SET v_town_lookup = NULLIF(TRIM(IFNULL(p_town, "")), "");

        -- 1) location LIKE postcode
        IF (v_postcode_lookup IS NOT NULL) THEN
            SELECT  locationId
            INTO    v_location_id
            FROM    geo_locations
            WHERE   location COLLATE utf8mb4_unicode_ci LIKE v_postcode_lookup COLLATE utf8mb4_unicode_ci
            ORDER BY locationId ASC
            LIMIT 1;
        END IF;

        -- 2) location LIKE CONCAT(postcode, '%', town, '%')
        IF (IFNULL(v_location_id, 0) = 0 AND v_postcode_lookup IS NOT NULL AND v_town_lookup IS NOT NULL) THEN
            SELECT  locationId
            INTO    v_location_id
            FROM    geo_locations
            WHERE   location COLLATE utf8mb4_unicode_ci LIKE CONCAT(v_postcode_lookup, "%", v_town_lookup, "%") COLLATE utf8mb4_unicode_ci
            ORDER BY locationId ASC
            LIMIT 1;
        END IF;

        -- 3) location LIKE town
        IF (IFNULL(v_location_id, 0) = 0 AND v_town_lookup IS NOT NULL) THEN
            SELECT  locationId
            INTO    v_location_id
            FROM    geo_locations
            WHERE   location COLLATE utf8mb4_unicode_ci LIKE v_town_lookup COLLATE utf8mb4_unicode_ci
            ORDER BY locationId ASC
            LIMIT 1;
        END IF;

        SET v_location_id = IFNULL(v_location_id, 0);

        SELECT userId, profileTitle INTO v_user_id, @pt
        FROM user_details
        WHERE userId = p_user_id;

        -- Profile title has changed, save it for admin to verify and notify admin
        IF (
            COALESCE(@pt, "") COLLATE utf8mb4_unicode_ci
            !=
            COALESCE(p_profile_title, "") COLLATE utf8mb4_unicode_ci
        ) THEN

            DELETE FROM user_details_unverified WHERE userId = p_user_id;
            INSERT INTO user_details_unverified (userId, profileTitle)
            VALUES (p_user_id, p_profile_title);

            UPDATE user_verifications
            SET     profileTitle = true,
                    outstanding = true
            WHERE   userId = p_user_id;

        END IF;

        -- Update profile
        UPDATE  user_details
        SET     preferredName      = p_preferred_name,
                title              = p_title,
                firstname          = p_firstname,
                lastname           = p_lastname,
                phone              = p_phone,
                mobile             = p_mobile,
                address1           = p_address1,
                address2           = p_address2,
                town               = p_town,
                county             = p_county,
                postcode           = p_postcode,
                countryId          = v_country_id,
                searchLocationId   = v_location_id,
                tutorsHome         = p_tutors_home,
                tutorTravels       = p_tutor_travels,
                tutorOnline        = p_tutor_online,
                teacher            = p_teacher,
                student            = p_student,
                degree             = p_degree
        WHERE   userId = v_user_id;

        SET v_affected_rows = 0;
        SET v_changed_rows = ROW_COUNT();
        SET v_success = true;

    ELSE
        SET v_country_found = false;
        SET v_msg = CONCAT("Country does not exist (", p_country, ").");

    END IF;

    SELECT
        v_user_id AS inserted_id,
        v_affected_rows AS affectedRows,
        v_changed_rows AS changedRows,
        v_success AS success,
        v_country_found AS countryFound,
        v_msg AS msg;

END;
