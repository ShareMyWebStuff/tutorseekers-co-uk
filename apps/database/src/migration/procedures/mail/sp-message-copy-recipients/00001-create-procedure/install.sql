/*

PROCEDURE : spMessageCopyRecipients

DESCRIPTION   : This 

*/
CREATE PROCEDURE `spMessageCopyRecipients`
				(
					IN	p_prev_msg_id		INT UNSIGNED,
					IN	p_reply_to_all		BOOLEAN,
					IN	p_msg_id			INT UNSIGNED
				)
BEGIN
	DECLARE v_cnt			INTEGER UNSIGNED;
    DECLARE v_affected_rows	INTEGER UNSIGNED;
    DECLARE v_changed_rows	INTEGER UNSIGNED;
	DECLARE v_success       BOOLEAN;

	IF (p_prev_msg_id IS NOT NULL AND p_msg_id IS NOT NULL) THEN

		IF (p_reply_to_all = true) THEN

			INSERT INTO messageRecipients (msg_id, user_grp_id, user_acc, mail_type)
			SELECT p_msg_id, user_grp_id, user_acc, CASE WHEN mail_type = 'S' THEN 'T' ELSE 'C' END
			FROM   messageRecipients
			WHERE  msg_id = p_prev_msg_id
			AND    mail_type != 'B';
			SET    v_success = true, v_affected_rows = row_count(), v_changed_rows = 0;

		ELSE

			INSERT INTO messageRecipients (msg_id, user_grp_id, user_acc, mail_type)
			SELECT p_msg_id, user_grp_id, user_acc, CASE WHEN mail_type = 'S' THEN 'T' ELSE mail_type END
			FROM   messageRecipients
			WHERE  msg_id = p_prev_msg_id
			AND    mail_type = 'S';
			SET    v_success = true, v_affected_rows = row_count(), v_changed_rows = 0;

		END IF;

	ELSE
		SET v_success = false, v_affected_rows = 0, v_changed_rows = 0;
	END IF;

	SELECT v_success as success, v_affected_rows as affectedRows, v_changed_rows as changedRows;

END

