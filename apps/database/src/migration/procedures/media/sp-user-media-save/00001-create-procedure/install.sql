/*

PROCEDURE : spUserMediaSave

DESCRIPTION   : This procedure inserts / updates the user_media record and sets a flag for admin to verify the media text.
				If there are previous verification issues they are deleted.

*/
CREATE PROCEDURE spUserMediaSave
(
	IN	p_user_id				INT UNSIGNED,
    IN	p_media_cat_id          SMALLINT UNSIGNED,
    IN	p_media_type_id         SMALLINT UNSIGNED,
    IN	p_slot_no	            SMALLINT UNSIGNED,
	IN	p_file_suffix			VARCHAR(5),
	IN	p_iss_ctry_id			MEDIUMINT UNSIGNED,
	IN	p_dbs_no				VARCHAR(12),
	IN	p_issue_expiry_dt		DATE
)
BEGIN

	DECLARE v_media_id		INTEGER UNSIGNED;
    DECLARE v_affected_rows	INTEGER UNSIGNED;
    DECLARE v_changed_rows	INTEGER UNSIGNED;
	DECLARE v_msg			VARCHAR(80);

	SET v_affected_rows = 0, 
		v_changed_rows = 0,
		v_msg = '';

	SELECT	COUNT(*)
	INTO	@cnt
	FROM	user_media
	WHERE	userId = p_user_id
	AND		mediaCatId = p_media_cat_id
	AND		slotNo      = p_slot_no;

	IF ( @cnt = 0) THEN
		INSERT INTO user_media ( userId, mediaCatId, mediaTypeId, slotNo, fileSuffix, issCtryId, dbsNo, issueExpiryDt ) 
		VALUES ( p_user_id, p_media_cat_id, p_media_type_id, p_slot_no, p_file_suffix, p_iss_ctry_id, p_dbs_no, p_issue_expiry_dt );
		SET v_media_id = LAST_INSERT_ID(), v_affected_rows = row_count(), v_changed_rows = 0;

		UPDATE	userVerifications
		SET		profile_photo = CASE WHEN p_media_cat_id = 1 THEN true ELSE profile_photo END,
				profile_video = CASE WHEN p_media_cat_id = 2 THEN true ELSE profile_video END,
				photo_id      = CASE WHEN p_media_cat_id = 3 THEN true ELSE photo_id END,
				address_id    = CASE WHEN p_media_cat_id = 4 THEN true ELSE address_id END,
				dbs           = CASE WHEN p_media_cat_id = 5 THEN true ELSE dbs END,
				photo         = CASE WHEN p_media_cat_id = 6 THEN true ELSE photo END,
				reference     = CASE WHEN p_media_cat_id = 7 THEN true ELSE reference END,
				outstanding = true
		WHERE	userId = p_user_id;

	ELSE
		SET v_media_id = null, v_affected_rows = 0, v_changed_rows = 0, v_msg = 'Slot is already taken.';

	END IF;

 	SELECT v_media_id as mediaId, v_affected_rows as affectedRows, v_changed_rows as changedRows, v_msg as msg;

END


