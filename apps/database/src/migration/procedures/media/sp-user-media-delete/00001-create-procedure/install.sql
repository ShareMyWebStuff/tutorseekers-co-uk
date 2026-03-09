/*
PROCEDURE : sp_user_media_delete

DESCRIPTION:
  Deletes a media row from the new media tables and updates user_verifications.
  If the deleted media is the active profile photo/video, the pointer in user_details
  is cleared (set to NULL).
  Compatibility wrapper spUserMediaDelete is also recreated to call this procedure.
*/

DROP PROCEDURE IF EXISTS `sp_user_media_delete`;
DROP PROCEDURE IF EXISTS `spUserMediaDelete`;

CREATE PROCEDURE `sp_user_media_delete`
(
    IN p_user_id      INT UNSIGNED,
    IN p_media_id     INT UNSIGNED,
    IN p_media_cat_id SMALLINT UNSIGNED
)
BEGIN
    DECLARE v_remaining_cnt INT UNSIGNED DEFAULT 0;
    DECLARE v_scope CHAR(1) DEFAULT 'E';

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    IF p_media_cat_id IN (1, 2) THEN
        SET v_scope = 'P';
    ELSEIF p_media_cat_id IN (3, 4, 5, 6, 7) THEN
        SET v_scope = 'A';
    ELSE
        SET v_scope = 'E';
    END IF;

    START TRANSACTION;

    IF v_scope = 'P' THEN
        DELETE FROM user_media_profile_rejection
        WHERE userId = p_user_id
          AND mediaId = p_media_id;

        DELETE FROM user_media_profile
        WHERE userId = p_user_id
          AND mediaId = p_media_id
          AND mediaCatId = p_media_cat_id;

        IF p_media_cat_id = 1 THEN
            UPDATE user_details
            SET photoMediaId = NULL
            WHERE userId = p_user_id
              AND photoMediaId = p_media_id;
        ELSEIF p_media_cat_id = 2 THEN
            UPDATE user_details
            SET videoMediaId = NULL
            WHERE userId = p_user_id
              AND videoMediaId = p_media_id;
        END IF;

        SELECT COUNT(*)
        INTO v_remaining_cnt
        FROM user_media_profile
        WHERE userId = p_user_id
          AND mediaCatId = p_media_cat_id
          AND status = 'U';

    ELSEIF v_scope = 'A' THEN
        DELETE FROM user_media_auth_rejection
        WHERE userId = p_user_id
          AND mediaId = p_media_id;

        DELETE FROM user_media_auth
        WHERE userId = p_user_id
          AND mediaId = p_media_id
          AND mediaCatId = p_media_cat_id;

        SELECT COUNT(*)
        INTO v_remaining_cnt
        FROM user_media_auth
        WHERE userId = p_user_id
          AND mediaCatId = p_media_cat_id
          AND status = 'U';

    ELSE
        DELETE FROM user_media_exam_rejection
        WHERE userId = p_user_id
          AND mediaId = p_media_id;

        DELETE FROM user_media_exam
        WHERE userId = p_user_id
          AND mediaId = p_media_id
          AND mediaCatId = p_media_cat_id;

        SELECT COUNT(*)
        INTO v_remaining_cnt
        FROM user_media_exam
        WHERE userId = p_user_id
          AND mediaCatId = p_media_cat_id
          AND status = 'U';
    END IF;

    UPDATE user_verifications
    SET
        profilePhoto = CASE WHEN p_media_cat_id = 1 THEN v_remaining_cnt > 0 ELSE profilePhoto END,
        profileVideo = CASE WHEN p_media_cat_id = 2 THEN v_remaining_cnt > 0 ELSE profileVideo END,
        photoId      = CASE WHEN p_media_cat_id = 3 THEN v_remaining_cnt > 0 ELSE photoId END,
        addressId    = CASE WHEN p_media_cat_id = 4 THEN v_remaining_cnt > 0 ELSE addressId END,
        dbs          = CASE WHEN p_media_cat_id = 5 THEN v_remaining_cnt > 0 ELSE dbs END,
        photo        = CASE WHEN p_media_cat_id = 6 THEN v_remaining_cnt > 0 ELSE photo END,
        reference    = CASE WHEN p_media_cat_id = 7 THEN v_remaining_cnt > 0 ELSE reference END,
        qualCert     = CASE WHEN p_media_cat_id = 8 THEN v_remaining_cnt > 0 ELSE qualCert END,
        outstanding  = CASE
            WHEN
                (CASE WHEN p_media_cat_id = 1 THEN v_remaining_cnt > 0 ELSE profilePhoto END) OR
                (CASE WHEN p_media_cat_id = 2 THEN v_remaining_cnt > 0 ELSE profileVideo END) OR
                photo_vs_photo_id OR
                (CASE WHEN p_media_cat_id = 6 THEN v_remaining_cnt > 0 ELSE photo END) OR
                (CASE WHEN p_media_cat_id = 3 THEN v_remaining_cnt > 0 ELSE photoId END) OR
                (CASE WHEN p_media_cat_id = 4 THEN v_remaining_cnt > 0 ELSE addressId END) OR
                (CASE WHEN p_media_cat_id = 5 THEN v_remaining_cnt > 0 ELSE dbs END) OR
                (CASE WHEN p_media_cat_id = 7 THEN v_remaining_cnt > 0 ELSE reference END) OR
                groupName OR addSubject OR profileTitle OR about OR
                (CASE WHEN p_media_cat_id = 8 THEN v_remaining_cnt > 0 ELSE qualCert END)
            THEN TRUE
            ELSE FALSE
        END
    WHERE userId = p_user_id;

    COMMIT;

    SELECT p_media_id AS mediaId, v_remaining_cnt AS remainingCount;
END;

CREATE PROCEDURE `spUserMediaDelete`
(
    IN p_user_id      INT UNSIGNED,
    IN p_media_id     INT UNSIGNED,
    IN p_media_cat_id SMALLINT UNSIGNED
)
BEGIN
    CALL sp_user_media_delete(p_user_id, p_media_id, p_media_cat_id);
END;
