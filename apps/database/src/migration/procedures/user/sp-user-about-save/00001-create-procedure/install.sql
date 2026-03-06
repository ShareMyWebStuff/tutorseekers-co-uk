/*

PROCEDURE : spUserAboutSave

DESCRIPTION   : This procedure inserts / updates the user_about record and sets a flag for admin to verify the about text.
				If there are previous verification issues they are deleted.

*/
CREATE PROCEDURE spUserAboutSave
				(
					IN	p_user_id				INT UNSIGNED,
					IN	p_about_you				VARCHAR(5000),
					IN	p_experience			VARCHAR(5000),
					IN	p_methods				VARCHAR(5000)
				)
BEGIN

	DECLARE v_user_id		INTEGER UNSIGNED;
    DECLARE v_affected_rows	INTEGER UNSIGNED;
    DECLARE v_changed_rows	INTEGER UNSIGNED;
	DECLARE v_msg			VARCHAR(80);

	SET v_affected_rows = 0, 
		v_changed_rows = 0,
		v_msg = '';

	SELECT	COUNT(*)
	INTO	@cnt
	FROM	user_about_new
	WHERE	userId = p_user_id;

	IF ( @cnt = 0) THEN
		INSERT INTO user_about_new ( userId, aboutYouNew, experienceNew, methodsNew ) VALUES ( p_user_id, p_about_you, p_experience, p_methods );
		SET v_affected_rows = row_count(), v_changed_rows = 0;

        -- Set a flag to ensure admin verify the about section
		IF (v_affected_rows != 0) THEN

			UPDATE	user_verifications
			SET		about = true,
					outstanding = true
			WHERE	userId = p_user_id;

		END IF;
	ELSE
		UPDATE	user_about_new
		SET		aboutYouNew			= p_about_you,
				experienceNew			= p_experience,
				methodsNew				= p_methods
		WHERE	userId = p_user_id;
		SET v_affected_rows = 0, v_changed_rows = row_count();

		IF (v_changed_rows != 0) THEN

			-- Set a flag to ensure admin verify the about section
			UPDATE	user_verifications
			SET		about = true,
					outstanding = true
			WHERE	userId = p_user_id;

			-- Delete any verification comments from admin
			DELETE FROM user_about_error WHERE userId = p_user_id;

		END IF;

	END IF;

 	SELECT v_affected_rows as affectedRows, v_changed_rows as changedRows, v_msg as msg;

END


