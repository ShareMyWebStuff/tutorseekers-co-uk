/*

PROCEDURE : spGroupCreate

DESCRIPTION   : This greates a group

DELETE FROM userGroup;
CALL spGroupCreate ( 4000, 'Sausages', false);
SELECT * FROM userGroup;

*/
CREATE PROCEDURE `spGroupCreate`
				(
					IN	p_group_owner_id	INT UNSIGNED,
					IN  p_group_name		VARCHAR(50),
					IN	p_mailbox			BOOLEAN,
					IN	p_admin				BOOLEAN,
					OUT p_group_id			INT UNSIGNED
				)
BEGIN
    DECLARE v_affected_rows	INTEGER UNSIGNED;
    DECLARE v_changed_rows	INTEGER UNSIGNED;
	DECLARE v_success       BOOLEAN;
	DECLARE v_group_id		INTEGER UNSIGNED;
	DECLARE v_msg			VARCHAR(80);
	DECLARE v_cnt           INTEGER UNSIGNED;

	SET v_success = true,
		v_group_id = 0,
		v_msg = 'Group created.';

	IF (p_group_owner_id IS NULL OR p_group_owner_id < 1) THEN
		SET v_msg = 'Please enter a group owner id.',
			v_success  = false;
	END IF;

	IF (v_success = true AND p_group_name IS NULL AND p_group_name != '' ) THEN
		SET v_msg = 'Please enter a name for the group.',
			v_success  = false;
	END IF;

	-- IF (v_success = true ) THEN

	-- 	SELECT COUNT(*)
	-- 	INTO   v_cnt
	-- 	FROM   userGroup
	-- 	WHERE  group_name = p_group_name;

	-- 	IF ( v_cnt > 0) THEN
	-- 		SET v_msg = 'This group name already exists.',
	-- 			v_success  = false;
	-- 	END IF;

	-- END IF;

	IF (v_success = true ) THEN

		INSERT INTO userGroup ( group_owner_id, group_name, no_members, mailbox, active, verified ) 
		VALUES ( p_group_owner_id, p_group_name, 0, p_mailbox, true, true );
		SET p_group_id = LAST_INSERT_ID(), v_affected_rows = row_count(), v_changed_rows = 0;

		IF ( p_group_id IS NOT NULL ) THEN
			-- Set a flag for admin to verify the group name
			IF (p_admin = false) THEN
				UPDATE	userVerifications
				SET		outstanding	= true,
						group_name	= true
				WHERE	userId = p_group_owner_id;
			END IF;

			-- Create a row in messagesUnseen so messages received can be seen
			INSERT INTO messagesUnseen ( user_grp_id, user_acc, no_messages, no_profile_visits, no_favourites ) VALUES ( p_group_id, false, 0, 0, 0 );

		END IF;

	END IF;

	SELECT v_success as success, p_group_id as group_id, v_affected_rows as affectedRows, v_changed_rows as changedRows, v_msg as msg;

END


