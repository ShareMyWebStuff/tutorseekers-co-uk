/*

PROCEDURE : spAboutSetUnverified

DESCRIPTION   : This procedure rejects the tutors about section

*/

CREATE PROCEDURE spAboutSetUnverified
				(
					IN	p_admin_user_id			INT UNSIGNED,
					IN	p_profile_user_id		INT UNSIGNED,
					IN	p_about_you				VARCHAR(1000),
					IN	p_experience			VARCHAR(1000),
					IN	p_methods				VARCHAR(1000)
				)
BEGIN

    DECLARE v_affected_rows	INTEGER UNSIGNED;
    DECLARE v_changed_rows	INTEGER UNSIGNED;
	DECLARE v_msg			VARCHAR(80);

	SET v_affected_rows = 0, 
		v_changed_rows = 0;

	-- Check there is a row on user_about_new
	SELECT	COUNT(*)
	INTO	@err_cnt
	FROM	user_about_error
	WHERE	userId		= p_profile_user_id;

	IF (@err_cnt = 0) THEN

		INSERT INTO user_about_error ( userId, aboutYouError, experienceError, methodsError, verifiedBy )
		VALUES ( p_profile_user_id, p_about_you, p_experience, p_methods, p_admin_user_id );
		SET	v_affected_rows = 0, v_changed_rows = row_count();

	ELSE

		UPDATE 	user_about_error
		SET		aboutYouError = p_about_you,
				experienceError = p_experience,
				methodsError = p_methods,
				verifiedBy = p_admin_user_id
		WHERE  userId = p_profile_user_id;
		SET	v_affected_rows = 0, v_changed_rows = row_count();

	END IF;

	-- DELETE FROM userAboutUnverified WHERE userId = p_profile_user_id;

	UPDATE	userVerifications
	SET		about = true,
			outstanding = CASE WHEN profile_photo OR profile_video OR photo_vs_photo_id OR photo OR photo_id OR address_id OR dbs OR reference OR group_name OR add_subject OR profileTitle OR about OR qual_cert THEN true ELSE false END
	WHERE	userId = p_profile_user_id;

	CALL spMessageSend ( NULL,       NULL, 1, 'We have reviewed your about you section and found it not acceptible for our site. We have added a comment which you can view when editing your about you section. Your about you section will be hidden until this is resolved. Kind Regards Admin',    p_profile_user_id, true, 'T', @msg10, @ult10, @msg10BccUser);

 	SELECT v_affected_rows as affectedRows, v_changed_rows as changedRows, v_msg as msg;

END



