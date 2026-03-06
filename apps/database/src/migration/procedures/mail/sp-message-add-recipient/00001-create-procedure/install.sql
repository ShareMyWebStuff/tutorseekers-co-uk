/*

PROCEDURE : spMessageAddRecipient

DESCRIPTION   : This sends a message

*/
CREATE PROCEDURE `spMessageAddRecipient`
				(
					IN  p_bcc_user_id		INT UNSIGNED,
					IN	p_msg_id			INT UNSIGNED,
					IN	p_user_grp_id		INT UNSIGNED,
					IN	p_user_acc			BOOLEAN,
					IN	p_mail_type			CHAR(1)
				)
BEGIN
	DECLARE v_cnt			INTEGER UNSIGNED;
    DECLARE v_affected_rows	INTEGER UNSIGNED;
    DECLARE v_changed_rows	INTEGER UNSIGNED;
	DECLARE v_success       BOOLEAN;
	DECLARE v_msg			VARCHAR(1000);

	SET v_success = true, v_msg='Recipient added.';

	IF ( p_bcc_user_id IS NOT NULL ) THEN

		SET v_success = false, v_affected_rows = 0, v_changed_rows = 0, v_msg = "Sorry you cannot set recipients on a message you were bcc'ed on.";

	END IF;

	IF (v_success = true AND p_msg_id IS NOT NULL ) THEN

		-- Insert message
		INSERT INTO messageRecipients ( msg_id, user_grp_id, user_acc, mail_type ) VALUES ( p_msg_id, p_user_grp_id, p_user_acc, p_mail_type );
		SET v_success = true, v_affected_rows = row_count(), v_changed_rows = 0;

	ELSE
		SET v_success = false, v_affected_rows = 0, v_changed_rows = 0;
	END IF;

	SELECT v_success as success, v_msg as msg, v_affected_rows as affectedRows, v_changed_rows as changedRows;

END

