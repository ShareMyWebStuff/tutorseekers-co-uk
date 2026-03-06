/*

PROCEDURE : spCertificateSetUnverified

DESCRIPTION   : This procedure rejects the tutors certificate section

*/

CREATE PROCEDURE spCertificateSetUnverified
				(
					IN	p_admin_user_id			INT UNSIGNED,
					IN	p_profile_user_id		INT UNSIGNED,
					IN	p_certificate_id		INT UNSIGNED,
					IN	p_comment				VARCHAR(1000)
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
	FROM	user_exam_certificate_error
	WHERE	certificateId		= p_certificate_id;

	IF (@err_cnt = 0) THEN

		INSERT INTO user_exam_certificate_error ( userId, certificateId, comment, verifiedBy )
		VALUES ( p_profile_user_id, p_certificate_id, p_comment, p_admin_user_id );
		SET	v_affected_rows = 0, v_changed_rows = row_count();

	ELSE

		UPDATE 	user_exam_certificate_error
		SET		comment = p_comment,
				verifiedBy = p_admin_user_id
		WHERE  	certificateId = p_certificate_id;
		SET	v_affected_rows = 0, v_changed_rows = row_count();

	END IF;

	UPDATE	userVerifications
	SET		qual_cert = true,
			outstanding = CASE WHEN about OR profile_photo OR profile_video OR photo OR dbs OR photo_id OR address_id OR reference OR group_name OR add_subject OR profileTitle  THEN true ELSE false END
	WHERE	userId = p_profile_user_id;

	CALL spMessageSend ( NULL,       NULL, 1, 'We have reviewed your certificate and have rejected it. We have added a comment which you can view when editing your about you section. Your certificate and exams will be hidden until this is resolved. Kind Regards Admin',    p_profile_user_id, true, 'T', @msg10, @ult10, @msg10BccUser);

 	SELECT v_affected_rows as affectedRows, v_changed_rows as changedRows, v_msg as msg;

END



