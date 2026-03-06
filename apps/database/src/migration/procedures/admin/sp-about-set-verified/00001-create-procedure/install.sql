/*

PROCEDURE : spAboutSetVerified

DESCRIPTION   : This procedure sets the about to verified

*/

CREATE PROCEDURE spAboutSetVerified
				(
					IN	p_admin_user_id			INT UNSIGNED,
					IN	p_profile_user_id		INT UNSIGNED
				)
BEGIN

	DECLARE v_user_id		INTEGER UNSIGNED;
    DECLARE v_affected_rows	INTEGER UNSIGNED;
    DECLARE v_changed_rows	INTEGER UNSIGNED;
	DECLARE v_msg			VARCHAR(80);

	SET v_affected_rows = 0, 
		v_changed_rows = 0;

	-- Check if there is a row on user_about
	SELECT	COUNT(*)
	INTO	@orig_cnt
	FROM	user_about
	WHERE	userId		= p_profile_user_id;

	-- Check there is a row on user_about_new
	SELECT	COUNT(*)
	INTO	@new_cnt
	FROM	user_about_new
	WHERE	userId		= p_profile_user_id;

	IF (@new_cnt = 0) THEN
		set v_msg = 'About does not exist.'; 
	ELSE

		-- New about exists, need to put it live
		IF (@orig_cnt = 0) THEN

			INSERT INTO user_about 
			SELECT userId, about_you_new, experience_new, methods_new, p_admin_user_id
			FROM   user_about_new
			WHERE  userId = p_profile_user_id;
			SET	v_affected_rows = 0, v_changed_rows = row_count();

		ELSE

			UPDATE 	user_about a
					INNER JOIN user_about_new an ON a.userId = an.userId
			SET		a.aboutYou = an.about_you_new,
					a.experience = an.experience_new,
					a.methods = an.methods_new,
					a.verifiedBy = p_admin_user_id
			WHERE  a.userId = p_profile_user_id;
			SET	v_affected_rows = 0, v_changed_rows = row_count();

		END IF;

		DELETE FROM user_about_new where userId = p_profile_user_id;

		UPDATE	userVerifications
		SET		about = false,
				outstanding = CASE WHEN profile_photo OR profile_video OR photo_vs_photo_id OR photo OR photo_id OR address_id OR dbs OR reference OR group_name OR add_subject OR profileTitle OR about OR qual_cert THEN true ELSE false END
		WHERE	userId = p_profile_user_id;

	END IF;

	-- SELECT	verifiedBy
	-- INTO	@verifiedBy
	-- FROM	user_about
	-- WHERE	userId		= p_profile_user_id;
	-- SET 	@cnt = row_count();

	-- IF (@cnt = 0) THEN
	-- 	set v_msg = 'User does not exist.'; 
	-- ELSE
	-- 	IF (@verifiedBy = true) THEN
	-- 		set v_msg = 'User is already verified.'; 
	-- 	ELSE
	-- 		UPDATE	user_about
	-- 		SET		verifiedBy = p_user_id,
	-- 				about_you_verified	= true,
	-- 				experience_verified	= true,
	-- 				methods_verified 	= true
	-- 		WHERE	userId		= p_profile_user_id;
	-- 		SET	v_affected_rows = 0, v_changed_rows = row_count();
	-- 	END IF;

	-- 	DELETE FROM userAboutUnverified WHERE userId = p_profile_user_id;

	-- 	UPDATE	userVerifications
	-- 	SET		about = false,
	-- 			outstanding = CASE WHEN profile_photo OR profile_video OR photo OR dbs OR photo_id OR address_id OR reference OR group_name OR add_subject OR profileTitle THEN true ELSE false END
	-- 	WHERE	userId = p_profile_user_id;

	-- END IF;

 	SELECT v_affected_rows as affectedRows, v_changed_rows as changedRows, v_msg as msg;

END



