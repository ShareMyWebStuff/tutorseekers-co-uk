/*

PROCEDURE : spProfileVideoSetUnverified

DESCRIPTION   : This procedure rejects the tutors profile video section

*/

CREATE PROCEDURE spProfileVideoSetUnverified
				(
					IN	p_media_id				INT UNSIGNED,
					IN	p_profile_user_id		INT UNSIGNED,
					IN	p_admin_user_id			INT UNSIGNED,
					IN	p_comment				VARCHAR(1000)
				)
BEGIN

    DECLARE v_affected_rows	INTEGER UNSIGNED;
    DECLARE v_changed_rows	INTEGER UNSIGNED;
	DECLARE v_msg			VARCHAR(80);

	SET v_affected_rows = 0, 
		v_changed_rows = 0;

	-- Check there is a row on user_media_unverified
	SELECT	COUNT(*)
	INTO	@err_cnt
	FROM	user_media_unverified
	WHERE	mediaId	= p_media_id;

	UPDATE	user_media
	SET		status = 'E'
	WHERE	mediaId = p_media_id;

	IF (@err_cnt = 0) THEN

		INSERT INTO user_media_unverified ( mediaId, userId, comment, verifiedBy )
		VALUES ( p_media_id, p_profile_user_id, p_comment, p_admin_user_id );
		SET	v_affected_rows = 0, v_changed_rows = row_count();

	ELSE

		UPDATE 	user_media_unverified
		SET		userId		= p_profile_user_id,
				comment 	= p_comment,
				verifiedBy = p_admin_user_id
		WHERE	mediaId	= p_media_id;
		SET	v_affected_rows = 0, v_changed_rows = row_count();

	END IF;

	-- DELETE FROM userAboutUnverified WHERE userId = p_profile_user_id;

	UPDATE	userVerifications
	SET		profile_video = true,
			outstanding = CASE WHEN profile_photo OR profile_video OR photo_vs_photo_id OR photo OR photo_id OR address_id OR dbs OR reference OR group_name OR add_subject OR profileTitle OR about OR qual_cert THEN true ELSE false END
	WHERE	userId = p_profile_user_id;

	CALL spMessageSend ( NULL,       NULL, 1, 'We have reviewed your uploaded profile video and found it not acceptible for our site. We have added a comment which you can view from the profile video upload page. Kind Regards Admin',    p_profile_user_id, true, 'T', @msg10, @ult10, @msg10BccUser);

 	SELECT v_affected_rows as affectedRows, v_changed_rows as changedRows, v_msg as msg;

END



