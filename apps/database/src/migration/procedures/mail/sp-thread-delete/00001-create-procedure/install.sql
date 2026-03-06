CREATE PROCEDURE `spThreadDelete`
				(
					IN	p_ult_id			INT UNSIGNED,
					IN	p_user_grp_id		INT UNSIGNED,
					IN	p_user_acc			BOOLEAN
				)
BEGIN
    DECLARE v_affected_rows	INTEGER UNSIGNED;
    DECLARE v_changed_rows	INTEGER UNSIGNED;
	DECLARE v_no_msgs		SMALLINT UNSIGNED;

	-- Delete from the message status table
	DELETE
	FROM	messageStatus
	WHERE	msg_id IN ( SELECT msg_id FROM messages WHERE ult_id = p_ult_id )
	AND		user_grp_id = p_user_grp_id
	AND		user_acc = p_user_acc;
	SET		v_affected_rows = row_count(), v_changed_rows = 0;

	-- Check if there are any messages with no status rows
	CREATE TEMPORARY TABLE IF NOT EXISTS msgCnt AS ( SELECT m.msg_id, COUNT(ms.msg_id) as cnt FROM userMessages m LEFT OUTER JOIN messageStatus ms ON m.msg_id = ms.msg_id WHERE m.ult_id = p_ult_id GROUP BY m.msg_id);

	DELETE	FROM messageBlockedUsers
	WHERE	msg_id	IN (SELECT msg_id FROM msgCnt)
	AND		blocked_user_grp_id = p_user_grp_id
	AND		blocked_user_acc	= p_user_acc;

	IF EXISTS ( SELECT * FROM msgCnt WHERE cnt = 0 ) THEN
	BEGIN

		DELETE	FROM messageBlockedUsers
		WHERE	msg_id IN ( SELECT msg_id FROM msgCnt WHERE cnt = 0 );

		DELETE	FROM messageRecipients
		WHERE	msg_id IN ( SELECT msg_id FROM msgCnt WHERE cnt = 0 );

		DELETE	FROM messages
		WHERE	msg_id IN ( SELECT msg_id FROM msgCnt WHERE cnt = 0 );

	END;
	ELSE

		UPDATE	messages m
				INNER JOIN msgCnt mc ON m.msg_id = mc.msg_id
		SET		m.no_msgs = mc.cnt;

	END IF;

	DROP TEMPORARY TABLE IF EXISTS msgCnt;

	SELECT v_affected_rows as affectedRows, v_changed_rows as changedRows;

END

