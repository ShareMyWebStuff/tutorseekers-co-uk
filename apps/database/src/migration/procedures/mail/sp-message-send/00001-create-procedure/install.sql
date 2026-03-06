/*
	-- Previous message id
	prev_msg_id		Unique id of the message we are responding to

	-- Message From 
	userId			Unique id of the user sending the message - NULL if a system message
	mailbox_id		Unique id of a mailbox (if sent from one) - NULL if not sent from mailbox

	message			Message to be sent

	-- Message To
	user_grp_id		Unique id of user / group (or mailbox)
	user_acc		TRUE  - user_grp_id is a user
					FALSE - user_grp_id is a group or mailbox
	mail_type		T - To email
					C - CC email
					B - BCC email

	msg_id			Returns the unique message id

--
-- Parent 1000 messages Tutor 500
--
TRUNCATE TABLE messagesUnseen;
TRUNCATE TABLE messages;
TRUNCATE TABLE messageStatus;
TRUNCATE TABLE messageRecipients;

INSERT INTO messagesUnseen ( userId, no_messages, no_profile_visits, no_favourites ) VALUES (  500, 0, 0, 0);
INSERT INTO messagesUnseen ( userId, no_messages, no_profile_visits, no_favourites ) VALUES ( 1000, 0, 0, 0);

-- First message parent1000 -> tutor500
CALL spMessageSend ( NULL,       1000, NULL, 'Hi Ted, do you have availability ....', 500, true, 'T', @firstMsg1 );

-- Response. Tutor500 -> parent1000
CALL spMessageSend ( @firstMsg1, 500,  NULL, 'Hi Gina, only have time on Mondays ....', 1000, true, 'T', @firstMsg2 );

-- Response. Tutor500 -> parent1000
CALL spMessageSend ( @firstMsg2, 500,  NULL, 'Hi Gina, only have time on Mondays ....', 1000, true, 'T', @firstMsg3 );

-- Response. Tutor500 -> parent1000
CALL spMessageSend ( @firstMsg2, 500,  NULL, 'Hi Gina, only have time on Mondays ....', 1000, true, 'T', @firstMsg4 );

-- Response. parent1000 -> Tutor500
CALL spMessageSend ( @firstMsg2, 1000,  NULL, 'Hi Ted, excellent ....', 500, true, 'T', @firstMsg5 );

CALL spMessageDelete ( @firstMsg1, 500 );
CALL spMessageDelete ( @firstMsg1, 1000 );

SELECT * FROM messagesUnseen;
SELECT * FROM messages;
SELECT * FROM messageStatus;
SELECT * FROM messageRecipients;

+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++

--
-- System message to parent 1000
--
TRUNCATE TABLE group;
TRUNCATE TABLE groupMember;
TRUNCATE TABLE messagesUnseen;
TRUNCATE TABLE messages;
TRUNCATE TABLE messageStatus;
TRUNCATE TABLE messageRecipients;

CALL spGroupCreate ( 2000, 'Admin', true, @adminGrpId );
CALL spGroupVerify ( @adminGrpId );
CALL spGroupMemberCreate ( @adminGrpId, 500, true );
CALL spGroupMemberCreate ( @adminGrpId, 501, true );

INSERT INTO messagesUnseen ( userId, no_messages, no_profile_visits, no_favourites ) VALUES ( 1000, 0, 0, 0);

-- First message parent1000 -> tutor500
CALL spMessageSend ( NULL,       NULL, @adminGrpId, 'Hi Fredrick, we have deleted ...', 1000, true, 'T', @firstMsg1 );

-- Response - tutor not happy
CALL spMessageSend ( @firstMsg1, 1000, NULL, 'What was wrong with my dick pic ...', @adminGrpId, false, 'T', @firstMsg2 );

-- Response - tutor not happy
CALL spMessageSend ( @firstMsg2, 501, @adminGrpId, 'This is the wrong site if you want to post piccies like that...', 1000, true, 'T', @firstMsg3 );


CALL spMessageDelete ( @firstMsg1, 1000 );

CALL spMessageDelete ( @firstMsg3, 1 );
CALL spMessageDelete ( @firstMsg3, 1000 );


SELECT * FROM messagesUnseen;
SELECT * FROM messages;
SELECT * FROM messageStatus;
SELECT * FROM messageRecipients;



*/

CREATE PROCEDURE `spMessageSend`
				(
					IN	p_prev_msg_id		INT UNSIGNED,
					IN	p_user_id			INT UNSIGNED,
					IN  p_mailbox_id		INT UNSIGNED,
					IN	p_message			VARCHAR(1000),
					IN	p_user_grp_id		INT UNSIGNED,
					IN	p_user_acc			BOOLEAN,
					IN	p_mail_type			CHAR(1),
					OUT p_msg_id			INT UNSIGNED,
					OUT p_ult_id			INT UNSIGNED,
					OUT p_bcc_user_id		INT UNSIGNED
				)
BEGIN
    DECLARE v_affected_rows	INTEGER UNSIGNED;
    DECLARE v_changed_rows	INTEGER UNSIGNED;
	DECLARE v_success       BOOLEAN;
	DECLARE v_msg           VARCHAR(100);
	DECLARE v_prev_msg_id   INTEGER UNSIGNED;

	SET		v_prev_msg_id = NULL,
			v_success = true,
			p_ult_id = NULL,
			p_bcc_user_id = NULL,
			v_affected_rows = 0,
			v_changed_rows = 0,
			v_msg = 'Message created';

	-- If there is only one recipient check they are not blocked
	IF (p_user_acc IS NOT NULL AND p_user_grp_id IS NOT NULL AND p_mail_type IS NOT NULL ) THEN
		-- SELECT	blocked_user_id, NOT blocked_mailbox
		-- INTO	@blocked_user_id, @blocked_mailbox
		SELECT	blocked_user_grp_id, blocked_user_acc
		INTO	@blocked_user_grp_id, @blocked_user_acc
		FROM	messageBlock
		WHERE	p_mailbox_id IS NOT NULL AND ( user_grp_id = p_mailbox_id AND user_acc = false )
		OR		p_user_id IS NOT NULL AND ( user_grp_id = p_user_id AND user_acc = true );

		IF (p_user_grp_id = @blocked_user_grp_id AND p_user_acc = @blocked_user_acc ) THEN

			SET v_msg = 'This account is not currently accepting messages.',
				v_success = false;

		END IF;

	END IF;

	-- Check the previous message
	IF ( v_success = true AND p_prev_msg_id IS NOT NULL ) THEN

		SELECT msg_id, ult_id
		INTO   v_prev_msg_id, p_ult_id
		FROM   messages
		WHERE  msg_id = p_prev_msg_id;

		IF (v_prev_msg_id IS NULL) THEN
			SET v_msg = 'Message you are responding too does not exist.',
				v_success = false;
		END IF;

	END IF;

	-- Write the message
	IF ( v_success = true ) THEN
		IF ( p_message IS NOT NULL AND p_message != "" AND ( p_user_id IS NOT NULL OR p_mailbox_id IS NOT NULL ) ) THEN

			INSERT INTO messages ( parent_id, ult_id, userId, message, no_msgs ) VALUES ( v_prev_msg_id, p_ult_id, p_user_id, p_message, 0);
			SET p_msg_id = LAST_INSERT_ID(), v_affected_rows = row_count(), v_changed_rows = 0;

			IF ( p_ult_id IS NULL ) THEN
				UPDATE messages SET ult_id = p_msg_id WHERE msg_id = p_msg_id;
				SET p_ult_id = p_msg_id;
			END IF;

			-- Add who sent the message
			IF ( p_mailbox_id IS NOT NULL AND p_user_id IS NULL ) THEN
				INSERT INTO messageRecipients ( msg_id, user_grp_id, user_acc, mail_type ) VALUES ( p_msg_id, p_mailbox_id, false, 'A' );
			ELSEIF ( p_mailbox_id IS NOT NULL AND p_user_id IS NOT NULL ) THEN
				INSERT INTO messageRecipients ( msg_id, user_grp_id, user_acc, mail_type ) VALUES ( p_msg_id, p_mailbox_id, false, 'S' );
			ELSEIF ( p_user_id IS NOT NULL ) THEN
				INSERT INTO messageRecipients ( msg_id, user_grp_id, user_acc, mail_type ) VALUES ( p_msg_id, p_user_id, true, 'S' );
			END IF;

		ELSE

			SET v_msg = 'Please enter a message or who is sending this message.',
				v_success = false;

		END IF;

	END IF;

	-- Check who we are sending this too
	-- If a to is missed then it means who will be set after
	IF (v_success = true) THEN
		IF (p_user_acc IS NOT NULL AND p_user_grp_id IS NOT NULL AND p_mail_type IS NOT NULL ) THEN

			INSERT INTO messageRecipients ( msg_id, user_grp_id, user_acc, mail_type ) 
			VALUES ( p_msg_id, p_user_grp_id, p_user_acc, p_mail_type );

			-- Set the messages for each of the users
			-- CALL spMessagePropogateToUsers ( p_msg_id, p_user_id );
			
			-- CALL spMessagePropogateToUsers ( p_msg_id, p_user_id );

			CALL spMessagePropogateToUsers ( p_prev_msg_id, p_msg_id, p_ult_id, CASE WHEN p_mailbox_id IS NOT NULL THEN p_mailbox_id ELSE p_user_id END, CASE WHEN p_mailbox_id IS NOT NULL THEN true ELSE false END, @success );

			IF (@success = false) THEN
				SET v_msg = 'Error sending message. Maybe user is not receiving messages.';

				DELETE FROM messages WHERE msg_id = p_msg_id;
				DELETE FROM messageRecipients WHERE msg_id = p_msg_id;

			END IF;

		ELSEIF ( p_prev_msg_id IS NOT NULL AND p_user_id IS NOT NULL) THEN

			SELECT	user_grp_id
			INTO    p_bcc_user_id
			FROM	messageRecipients
			WHERE	user_grp_id = p_user_id
			AND		user_acc = true
			AND		mail_type = 'B';

		END IF;

	END IF;

	SELECT v_success as success, v_affected_rows as affectedRows, v_changed_rows as changedRows, p_msg_id as msgId, p_ult_id as ultId, p_bcc_user_id as bccId, p_msg_id as inserted_id, v_msg as msg;

END


