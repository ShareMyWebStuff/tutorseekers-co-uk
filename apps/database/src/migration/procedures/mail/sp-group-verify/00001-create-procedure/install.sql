/*

PROCEDURE : spGroupVerify

DESCRIPTION   : This verifies a group and activates it. Users can then be added to the group.

DELETE FROM userGroup;
CALL spGroupVerify ( 4000 );
SELECT * FROM userGroup;

*/
CREATE PROCEDURE `spGroupVerify`
				(
					IN	p_group_id			INT UNSIGNED
				)
BEGIN
    DECLARE v_affected_rows	INTEGER UNSIGNED;
    DECLARE v_changed_rows	INTEGER UNSIGNED;
	DECLARE v_success       BOOLEAN;
	DECLARE v_msg			VARCHAR(80);

	SET v_success = true,
		v_msg = 'Group verified.';

	IF (p_group_id IS NULL OR p_group_id < 1) THEN
		SET v_msg = 'Please enter a group id.',
			v_success  = false;
	END IF;

	IF (v_success = true ) THEN

		UPDATE	userGroup
		SET		verified = true,
				active = true
		WHERE	group_id = p_group_id;
		SET		v_affected_rows = row_count(), v_changed_rows = 0;

	END IF;

	SELECT v_success as success, v_affected_rows as affectedRows, v_changed_rows as changedRows, v_msg as msg;

END

