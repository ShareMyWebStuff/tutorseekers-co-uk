/*

PROCEDURE : spCertificateSetVerified

DESCRIPTION   : This procedure sets the certificate to verified

*/

CREATE PROCEDURE spCertificateSetVerified
				(
					IN	p_admin_user_id			INT UNSIGNED,
					IN	p_profile_user_id		INT UNSIGNED,
					IN	p_certificate_id		INT UNSIGNED
				)
BEGIN

	DECLARE v_user_id		INTEGER UNSIGNED;
    DECLARE v_affected_rows	INTEGER UNSIGNED;
    DECLARE v_changed_rows	INTEGER UNSIGNED;
	DECLARE v_msg			VARCHAR(80);

	SET v_affected_rows = 0, 
		v_changed_rows = 0;

	-- Check if there is a row on user_exam_certificate
	SELECT	COUNT(*)
	INTO	@cnt
	FROM	user_exam_certificate
	WHERE	certificateId		= p_certificate_id;

	IF (@cnt = 0) THEN
		set v_msg = 'Certificate does not exist.'; 
	ELSE

		-- Verify the media
		UPDATE 	mediaVerifyId
		SET		status = 'V',
				verifiedBy = p_admin_user_id
		WHERE	mediaId IN ( SELECT mediaId FROM user_exam_certificate WHERE certificateId = p_certificate_id );

		-- Verify the certificate
		UPDATE 	user_exam_certificate
		SET    	valid = true,
				verifiedBy = p_admin_user_id
		WHERE	certificateId = p_certificate_id;

		DELETE FROM user_exam_certificate_error where certificateId = p_certificate_id;

		UPDATE	userVerifications
		SET		qual_cert = false,
				outstanding = CASE WHEN profile_photo OR profile_video OR photo_vs_photo_id OR photo OR photo_id OR address_id OR dbs OR reference OR group_name OR add_subject OR profileTitle OR about OR qual_cert THEN true ELSE false END
		WHERE	userId = p_profile_user_id;

	END IF;

 	SELECT v_affected_rows as affectedRows, v_changed_rows as changedRows, v_msg as msg;

END



