CREATE PROCEDURE `spMessageDelete`
				(
					IN	p_msg_id				INT UNSIGNED,
					IN	p_user_grp_id			INT UNSIGNED,
					IN	p_user_acc				BOOLEAN
				)
BEGIN
    DECLARE v_affected_rows	INTEGER UNSIGNED;
    DECLARE v_changed_rows	INTEGER UNSIGNED;
	DECLARE v_deleted_rows  INTEGER UNSIGNED;
	DECLARE v_no_msgs		SMALLINT UNSIGNED;

	-- Delete the status messages
	DELETE FROM messageStatus
	WHERE	msg_id		= p_msg_id
	AND		user_grp_id = p_user_grp_id
	AND		user_acc	= p_user_acc;
	SET		v_affected_rows = row_count(), v_changed_rows = 0;

	-- If we have deleted rows 
	IF (v_affected_rows > 0) THEN

		DELETE FROM messages
		WHERE	msg_id = p_msg_id
		AND		no_msgs <= v_affected_rows;
		SET		v_deleted_rows = row_count();

		IF (v_deleted_rows = 0) THEN
			UPDATE	messages
			SET     no_msgs = no_msgs - v_affected_rows
			WHERE	msg_id	= p_msg_id;

			-- Delete the blocks the user has against them on this message
			DELETE	FROM messageBlockedUsers
			WHERE	msg_id	= p_msg_id
			AND		blocked_user_grp_id = p_user_grp_id
			AND		blocked_user_acc	= p_user_acc;

		ELSE
			DELETE FROM messageRecipients
			WHERE msg_id	= p_msg_id;

			DELETE FROM messageBlockedUsers 
			WHERE msg_id	= p_msg_id;

		END IF;

	END IF;

	SELECT v_affected_rows as affectedRows, v_changed_rows as changedRows;

END

