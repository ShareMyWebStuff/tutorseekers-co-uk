/*

PROCEDURE : spGroupMemberCreate

DESCRIPTION   : This adds a member to a group 

DELETE FROM userGroup;
CALL spGroupMemberCreate ( 4000, 'Sausages', false);
SELECT * FROM userGroup;

*/
CREATE PROCEDURE `spGroupMemberCreate`
				(
					IN	p_group_id	INT UNSIGNED,
					IN  p_user_id	INT UNSIGNED,
					IN	p_active	BOOLEAN
				)
BEGIN
    DECLARE v_affected_rows	INTEGER UNSIGNED;
    DECLARE v_changed_rows	INTEGER UNSIGNED;
	DECLARE v_success       BOOLEAN;
	DECLARE v_msg			VARCHAR(80);
	DECLARE v_cnt           INTEGER  UNSIGNED;

	SET v_success = true,
		v_msg = '';

	IF (p_group_id IS NULL OR p_group_id < 1) THEN
		SET v_msg = 'Please enter a group id.',
			v_success  = false;
	END IF;

	IF (v_success = true AND p_user_id IS NULL OR p_user_id < 1) THEN
		SET v_msg = 'Please enter a user id to add to the group.',
			v_success  = false;
	END IF;

	-- Create the group exists
	IF (v_success = true ) THEN
		SELECT	verified, active
		INTO    @verified, @active
		FROM	userGroup
		WHERE	group_id = p_group_id;
		SET @rc = row_count();

		IF (@rc != 1) THEN
			SET v_msg = 'Group does not exist.',
				v_success  = false;
		ELSEIF (@verified = false) THEN
			SET v_msg = 'Group is not verified.',
				v_success  = false;
		ELSEIF (@active = false) THEN
			SET v_msg = 'Group is not active.',
				v_success  = false;
		END IF;

	END IF;

	-- Check the user exists
	IF (v_success = true ) THEN
		SELECT	COUNT(*)
		INTO    @cnt
		FROM	userLogin
		WHERE	userId = p_user_id;

		IF (@cnt != 1) THEN
			SET v_msg = 'User specified does not exist.',
				v_success  = false;
		END IF;

	END IF;

	-- Check the user does not already exist in the group
	IF (v_success = true ) THEN

		SELECT COUNT(*)
		INTO   v_cnt
		FROM   groupMember
		WHERE  group_id = p_group_id
		AND    userId  = p_user_id;

		IF ( v_cnt > 0) THEN
			SET v_msg = 'This user already exists in the group.',
				v_success  = false;
		END IF;

	END IF;

	IF (v_success = true ) THEN

		INSERT INTO groupMember ( group_id, userId, active ) 
		VALUES ( p_group_id, p_user_id, p_active );
		SET v_affected_rows = row_count(), v_changed_rows = 0;

		IF ( v_affected_rows > 0) THEN
			SELECT COUNT(*)
			INTO   v_cnt
			FROM   groupMember
			WHERE  group_id = p_group_id;

			UPDATE userGroup SET no_members = v_cnt WHERE group_id = p_group_id;

		END IF;

	END IF;

	SELECT v_success as success, v_affected_rows as affectedRows, v_changed_rows as changedRows, v_msg as msg;

END


