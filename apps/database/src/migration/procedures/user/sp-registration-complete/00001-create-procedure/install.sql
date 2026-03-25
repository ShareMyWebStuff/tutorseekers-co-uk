DROP PROCEDURE IF EXISTS `spRegistrationComplete`;

CREATE PROCEDURE `spRegistrationComplete`
(
    IN p_user_id INT UNSIGNED,
    IN p_tutor BOOLEAN,
    IN p_parent BOOLEAN,
    IN p_student BOOLEAN,
    IN p_email_verified BOOLEAN,
    IN p_title CHAR(4),
    IN p_firstname VARCHAR(50),
    IN p_lastname VARCHAR(50),
    IN p_preferred_name VARCHAR(50),
    IN p_gender CHAR(2),
    IN p_address1 VARCHAR(80),
    IN p_address2 VARCHAR(80),
    IN p_town VARCHAR(80),
    IN p_county VARCHAR(80),
    IN p_postcode VARCHAR(11),
    IN p_country VARCHAR(50),
    IN p_phone VARCHAR(20),
    IN p_mobile VARCHAR(20),
    IN p_safeguarding TINYINT UNSIGNED,
    IN p_over_18 TINYINT UNSIGNED,
    IN p_right_to_work TINYINT UNSIGNED,
    IN p_only_account TINYINT UNSIGNED,
    IN p_agree_terms TINYINT UNSIGNED,
    IN p_ip VARCHAR(46),
    IN p_ip_city VARCHAR(100),
    IN p_ip_country VARCHAR(50)
)
BEGIN
    DECLARE v_success BOOLEAN;
    DECLARE v_user_id INT UNSIGNED;
    DECLARE v_affected_rows INT UNSIGNED;
    DECLARE v_changed_rows INT UNSIGNED;
    DECLARE v_location_id INT UNSIGNED;
    DECLARE v_country_id MEDIUMINT UNSIGNED;
    DECLARE v_country_found BOOLEAN;
    DECLARE p_verified_by BOOLEAN;
    DECLARE v_msg VARCHAR(100);

    SET v_success = FALSE;

    SELECT countryId
    INTO v_country_id
    FROM geo_countries
    WHERE country = p_country;

    IF (v_country_id IS NOT NULL) THEN
        SET v_country_found = TRUE;
        SET v_location_id = sf_geo_location_nearest_location_id_get(
            p_address2,
            p_town,
            p_county,
            p_postcode,
            v_country_id
        );

        SELECT userId, profileTitle
        INTO v_user_id, @pt
        FROM user_details
        WHERE userId = p_user_id;

        IF (v_user_id IS NULL) THEN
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
                phone,
                mobile,
                searchLocationId
            ) VALUES (
                p_user_id,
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
                v_country_id,
                p_phone,
                p_mobile,
                v_location_id
            );

            SET v_user_id = p_user_id,
                v_affected_rows = ROW_COUNT(),
                v_changed_rows = 0,
                v_success = CASE WHEN ROW_COUNT() = 1 THEN TRUE ELSE FALSE END;
        ELSE
            UPDATE user_details
            SET title = p_title,
                firstname = p_firstname,
                lastname = p_lastname,
                preferredName = p_preferred_name,
                gender = p_gender,
                address1 = p_address1,
                address2 = p_address2,
                town = p_town,
                county = p_county,
                postcode = p_postcode,
                countryId = v_country_id,
                phone = p_phone,
                mobile = p_mobile,
                searchLocationId = v_location_id
            WHERE userId = v_user_id;

            SET v_affected_rows = 0,
                v_changed_rows = ROW_COUNT(),
                v_success = TRUE;
        END IF;

        DELETE FROM user_details_unverified WHERE userId = v_user_id;

        IF (v_success = TRUE) THEN
            UPDATE userLogin
            SET tutor_acc = p_tutor,
                parent_acc = p_parent,
                student_acc = p_student,
                validated = p_email_verified,
                validated_email = p_email_verified
            WHERE userId = v_user_id;
        END IF;

        IF (v_success = TRUE) THEN
            DELETE FROM messagesUnseen WHERE user_grp_id = v_user_id AND user_acc = TRUE;
            INSERT INTO messagesUnseen (
                user_grp_id,
                user_acc,
                no_messages,
                no_profile_visits,
                no_favourites,
                reload_profile
            ) VALUES (
                v_user_id,
                TRUE,
                0,
                0,
                0,
                FALSE
            );

            SET v_success = CASE WHEN ROW_COUNT() = 1 THEN TRUE ELSE FALSE END;
        END IF;

        IF (v_success = TRUE) THEN
            DELETE FROM user_verifications WHERE userId = v_user_id;
            INSERT INTO user_verifications (
                userId,
                outstanding,
                profile_photo,
                profile_video,
                photo_vs_photo_id,
                photo,
                photo_id,
                address_id,
                dbs,
                reference,
                group_name,
                add_subject,
                profileTitle,
                about
            ) VALUES (
                v_user_id,
                FALSE,
                FALSE,
                FALSE,
                FALSE,
                FALSE,
                FALSE,
                FALSE,
                FALSE,
                FALSE,
                FALSE,
                FALSE,
                FALSE,
                FALSE
            );

            SET v_success = CASE WHEN ROW_COUNT() = 1 THEN TRUE ELSE FALSE END;
        END IF;

        IF (p_ip IS NOT NULL) THEN
            CALL spUserIpIns(p_user_id, p_ip, p_ip_city, p_ip_country);
        END IF;
    ELSE
        SET v_country_found = FALSE;
        SET v_msg = CONCAT('Country does not exist (', p_country, ').');
    END IF;

    SELECT
        v_user_id AS inserted_id,
        v_affected_rows AS affectedRows,
        v_changed_rows AS changedRows,
        v_success AS success,
        v_country_found AS countryFound,
        v_msg AS msg;
END;
