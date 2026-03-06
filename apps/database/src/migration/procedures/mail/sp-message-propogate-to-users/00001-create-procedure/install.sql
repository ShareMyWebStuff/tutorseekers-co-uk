/*

PROCEDURE : spMessagePropogateToUsers

DESCRIPTION   : This sends a message

*/
CREATE PROCEDURE `spMessagePropogateToUsers`
				(
					IN	p_prev_msg_id		INT UNSIGNED,
					IN	p_msg_id			INT UNSIGNED,
					IN	p_ult_id			INT UNSIGNED,
					IN  p_from_user_grp_id  INT UNSIGNED,
					IN  p_user_acc			BOOLEAN,
					OUT	p_success			BOOLEAN
				)
BEGIN
	DECLARE v_cnt			INTEGER UNSIGNED;
    DECLARE v_affected_rows	INTEGER UNSIGNED;
    DECLARE v_changed_rows	INTEGER UNSIGNED;
	DECLARE v_success       BOOLEAN;
	DECLARE v_msg_id		INTEGER UNSIGNED;
	DECLARE v_msg           VARCHAR(100);

	DELETE FROM messageBlockedUsers
	WHERE msg_id = p_msg_id;

	-- Copy blocked users from previous message
	IF ( p_prev_msg_id IS NOT NULL) THEN

		INSERT INTO messageBlockedUsers
		SELECT	p_msg_id, ult_id, blocked_user_grp_id, blocked_user_acc
		FROM	messageBlockedUsers
		WHERE	msg_id = p_prev_msg_id;

	END IF;

	-- Insert any new blocked users
	INSERT INTO messageBlockedUsers
	SELECT	p_msg_id, p_ult_id, a.user_grp_id, a.user_acc
	FROM	(
		SELECT	user_grp_id, true as user_acc
		FROM	messageRecipients m
		WHERE	msg_id = p_msg_id
		AND     m.user_acc = TRUE
		AND     m.mail_type IN ( 'T', 'C', 'B' )
		UNION
		SELECT m.user_grp_id, m.user_acc
		FROM   	messageRecipients m
				INNER JOIN userGroup g					ON	m.user_grp_id = g.group_id
														AND g.mailbox = true
														AND g.verified = true
														AND g.active = true
		WHERE  	msg_id = p_msg_id
		AND    	user_acc = false
		AND     m.mail_type IN ( 'T', 'C', 'B' )
		UNION
		SELECT 	gm.userId, true
		FROM   	messageRecipients m
				INNER JOIN userGroup g					ON	m.user_grp_id = g.group_id
														AND g.mailbox = false
														AND g.verified = true
														AND g.active = true
				INNER JOIN groupMember gm 		ON	m.user_grp_id = gm.group_id
														AND	gm.active = true
														AND ( p_from_user_grp_id IS NULL OR p_from_user_grp_id != gm.userId )
		WHERE  	msg_id = p_msg_id
		AND    	user_acc = false
		AND     m.mail_type IN ( 'T', 'C', 'B' )
		) a
		INNER JOIN messageBlock b ON	b.blocked_user_grp_id	= p_from_user_grp_id
										AND	b.blocked_user_acc 		= p_user_acc
                                        AND b.user_grp_id			= a.user_grp_id
                                        AND	b.blocked_user_acc      = a.user_acc
		LEFT OUTER JOIN messageBlockedUsers bu ON bu.msg_id = p_msg_id AND bu.blocked_user_grp_id = a.user_grp_id AND bu.blocked_user_acc = a.user_acc
		WHERE bu.msg_id IS NULL;

	-- Set the message to be sent to the unblocked users
	IF (p_msg_id IS NOT NULL) THEN

		DELETE FROM messageStatus WHERE msg_id = p_msg_id;

		-- msg_id, user_grp_id, mailbox, sent_received, msg_read, reply_to_all
		INSERT INTO messageStatus (msg_id, user_grp_id, user_acc, sent_received, msg_read, reply_to_all)
		SELECT	p_msg_id, a.user_grp_id, a.user_acc, a.sent_received, a.msg_read, a.reply_to_all
		FROM	(
			SELECT	msg_id, user_grp_id, true as user_acc, CASE WHEN mail_type = 'S' THEN 'S' ELSE 'R' END as sent_received, CASE WHEN mail_type = 'S' THEN true ELSE false END as msg_read, CASE WHEN m.mail_type = 'B' THEN false ELSE true END as reply_to_all
			-- SELECT	user_grp_id as userId, false as mailbox
			FROM	messageRecipients m
			WHERE	msg_id = p_msg_id
			AND     m.user_acc = TRUE
			AND     m.mail_type IN ( 'T', 'C', 'B' )
			UNION
			SELECT 	m.msg_id, m.user_grp_id, NOT g.mailbox, CASE WHEN mail_type = 'S' THEN 'S' ELSE 'R' END, CASE WHEN mail_type = 'S' THEN true ELSE false END, CASE WHEN m.mail_type = 'B' THEN false ELSE true END
--				SELECT	m.user_grp_id, NOT m.user_acc
			FROM   	messageRecipients m
					INNER JOIN userGroup g					ON	m.user_grp_id = g.group_id
															AND g.mailbox = true
															AND g.verified = true
															AND g.active = true
			WHERE  	msg_id = p_msg_id
			AND    	user_acc = false
			AND     m.mail_type IN ( 'T', 'C', 'B' )
			UNION
			SELECT 	m.msg_id, gm.userId, NOT g.mailbox, CASE WHEN mail_type = 'S' THEN 'S' ELSE 'R' END, CASE WHEN mail_type = 'S' THEN true ELSE false END, CASE WHEN m.mail_type = 'B' THEN false ELSE true END
			-- SELECT 	gm.userId, false
			FROM   	messageRecipients m
					INNER JOIN userGroup g					ON	m.user_grp_id = g.group_id
															AND g.mailbox = false
															AND g.verified = true
															AND g.active = true
					INNER JOIN groupMember gm 		ON	m.user_grp_id = gm.group_id
															AND	gm.active = true
															AND ( @p_from_user_grp_id IS NULL OR @p_from_user_grp_id != gm.userId )
			WHERE  	msg_id = p_msg_id
			AND    	user_acc = false
			AND     m.mail_type IN ( 'T', 'C', 'B' )
			) a
			LEFT OUTER JOIN messageBlockedUsers b 	ON	b.msg_id 				= p_msg_id
															AND b.blocked_user_grp_id 	= a.user_grp_id
															AND	b.blocked_user_acc 		= a.user_acc
		WHERE	b.msg_id IS NULL
		AND		NOT ( a.user_grp_id = p_from_user_grp_id AND a.user_acc = p_user_acc );
		SET 	v_success = true, v_affected_rows = row_count(), v_changed_rows = 0;

		IF ( v_affected_rows = 0) THEN
			SET v_msg = 'Message did not send due to no recipients accepting message.',
				v_success = false;
		ELSE

			-- Add the send record as we have successfully sent the message to atleast one recipient
			INSERT INTO messageStatus (msg_id, user_grp_id, user_acc, sent_received, msg_read, reply_to_all)
			SELECT	msg_id, user_grp_id, user_acc, mail_type, true, true
			FROM	messageRecipients
			WHERE	msg_id = p_msg_id
			AND		mail_type = 'S';
			SET		@send_cnt = row_count();

			-- Set the number of messages sent
			UPDATE  messages 
			SET     no_msgs = v_affected_rows + @send_cnt
			WHERE   msg_id = p_msg_id;

			-- Set the unseen messages count
			UPDATE	messagesUnseen ms
					INNER JOIN messageStatus ums	ON	ms.user_grp_id = ums.user_grp_id
														AND ms.user_acc    = ums.user_acc
			SET		no_messages = no_messages + 1
			WHERE   ums.msg_id  = p_msg_id
			AND 	ums.sent_received = 'R';

		END IF;
	ELSE
		SET v_success = false, v_affected_rows = 0, v_changed_rows = 0;
	END IF;

	SET p_success = v_success;

	SELECT v_success as success, v_affected_rows as affectedRows, v_changed_rows as changedRows;

END


