/*

PROCEDURE : spProfileVideoSetVerified

DESCRIPTION   : This procedure sets the profile video to verified

*/

CREATE PROCEDURE spProfileVideoSetVerified
				(
					IN	p_admin_user_id			INT UNSIGNED,
					IN	p_profile_user_id		INT UNSIGNED,
					IN	p_media_id				INT UNSIGNED
				)
BEGIN

	DECLARE v_user_id		INTEGER UNSIGNED;
    DECLARE v_affected_rows	INTEGER UNSIGNED;
    DECLARE v_changed_rows	INTEGER UNSIGNED;
	DECLARE v_msg			VARCHAR(80);

	UPDATE	user_media
	SET		verifiedBy = p_admin_user_id,
			status		= 'V'
	WHERE	mediaId	= p_media_id;
	SET	v_affected_rows = 0, v_changed_rows = row_count();

	DELETE FROM user_media_unverified where mediaId = p_media_id;

	SELECT 	COUNT(*)
	INTO   	@CNT
	FROM	user_media
	WHERE	userId = p_profile_user_id
	AND		mediaCatId = 2
	AND     status = 'U';

	UPDATE	userVerifications
	SET		profile_video = CASE WHEN @CNT > 0 THEN true ELSE false END,
			outstanding = CASE WHEN profile_photo OR profile_video OR photo_vs_photo_id OR photo OR photo_id OR address_id OR dbs OR reference OR group_name OR add_subject OR profileTitle OR about OR qual_cert THEN true ELSE false END
	WHERE	userId = p_profile_user_id;

 	SELECT v_affected_rows as affectedRows, v_changed_rows as changedRows, v_msg as msg;

END



