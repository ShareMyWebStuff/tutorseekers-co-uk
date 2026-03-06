/*

PROCEDURE : spGroupMemberActivity

DESCRIPTION   : This sets the activity flag of a member of a group

DELETE FROM userGroup;
CALL spGroupMemberActivity ( 4000, 'Sausages', false);
SELECT * FROM userGroup;

*/
CREATE PROCEDURE `spGroupMemberActivity`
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
		SELECT	COUNT(*)
		INTO    @cnt
		FROM	groupMember
		WHERE	group_id = p_group_id
		AND     userId = p_user_id;
		SET @rc = row_count();

		IF (@rc != 1) THEN
			SET v_msg = 'User does not exist in group.',
				v_success  = false;
		END IF;

	END IF;

	IF (v_success = true ) THEN

		UPDATE groupMember
		SET    active = p_active
		WHERE  group_id = p_group_id
		AND    userId = p_user_id;
		SET v_affected_rows = row_count(), v_changed_rows = 0;

	END IF;

	SELECT v_success as success, v_affected_rows as affectedRows, v_changed_rows as changedRows, v_msg as msg;

END


