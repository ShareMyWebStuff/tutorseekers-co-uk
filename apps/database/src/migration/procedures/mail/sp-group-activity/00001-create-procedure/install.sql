/*

PROCEDURE : spGroupActivity

DESCRIPTION   : This sets the groups activity

DELETE FROM userGroup;
CALL spGroupActivity ( 4000, true );
SELECT * FROM userGroup;

*/
CREATE PROCEDURE `spGroupActivity`
				(
					IN	p_group_id			INT UNSIGNED,
					IN	p_activity			BOOLEAN
				)
BEGIN
    DECLARE v_affected_rows	INTEGER UNSIGNED;
    DECLARE v_changed_rows	INTEGER UNSIGNED;
	DECLARE v_success       BOOLEAN;
	DECLARE v_msg			VARCHAR(80);

	SET v_success = true,
		v_msg = 'Group activity set.';

	IF (p_group_id IS NULL OR p_group_id < 1) THEN
		SET v_msg = 'Please enter a group id.',
			v_success  = false;
	END IF;

	IF (v_success = true ) THEN
		SELECT	verified
		INTO    @verified
		FROM	userGroup
		WHERE	group_id = p_group_id;
		SET		v_affected_rows = row_count();

		IF ( v_affected_rows = 0 ) THEN
			SET v_msg = 'This group does not exist.',
				v_success  = false;
		ELSEIF (@verified = false) THEN
			SET v_msg = 'The group needs to be verified by admin.',
				v_success  = false;
		END IF;

	END IF;


	IF (v_success = true ) THEN

		UPDATE	userGroup
		SET		active = p_activity
		WHERE	group_id = p_group_id;
		SET		v_affected_rows = row_count(), v_changed_rows = 0;

	END IF;

	SELECT v_success as success, v_affected_rows as affectedRows, v_changed_rows as changedRows, v_msg as msg;

END

