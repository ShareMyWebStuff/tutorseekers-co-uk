/*
PROCEDURE : spSaveProfileOverview

DESCRIPTION:
  Recreates procedure with explicit collation handling to avoid
  mixed-collation errors when matching country/profile-title values.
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
    DECLARE v_success        BOOLEAN;
    DECLARE v_user_id        INTEGER UNSIGNED;
    DECLARE v_affected_rows  INTEGER UNSIGNED;
    DECLARE v_changed_rows   INTEGER UNSIGNED;
    DECLARE v_location_id    INTEGER UNSIGNED;
    DECLARE v_country_id     MEDIUMINT UNSIGNED;
    DECLARE v_country_found  BOOLEAN;
    DECLARE p_verified_by    BOOLEAN;
    DECLARE v_msg            VARCHAR(100);

    SET v_success = false;

    -- Check if country exists
    SELECT countryId
    INTO   v_country_id
    FROM   geo_countries
    WHERE  country COLLATE utf8mb4_unicode_ci = p_country COLLATE utf8mb4_unicode_ci
    LIMIT 1;

    IF (v_country_id IS NOT NULL) THEN

        SET v_country_found = true;
        SET v_location_id = sf_geo_location_nearest_location_id_get(
            p_address2, p_town, p_county, p_postcode, v_country_id
        );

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
