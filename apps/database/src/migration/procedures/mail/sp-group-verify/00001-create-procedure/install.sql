DROP PROCEDURE IF EXISTS `spGroupVerify`;

CREATE PROCEDURE `spGroupVerify`(
    IN p_group_id INT UNSIGNED
)
BEGIN
    DECLARE v_success BOOLEAN DEFAULT TRUE;
    DECLARE v_msg VARCHAR(80) DEFAULT 'Group verified.';
    DECLARE v_affected_rows INT UNSIGNED DEFAULT 0;
    DECLARE v_changed_rows INT UNSIGNED DEFAULT 0;

    IF p_group_id IS NULL OR p_group_id < 1 THEN
        SET v_msg = 'Please enter a group id.',
            v_success = FALSE;
    END IF;

    IF v_success = TRUE THEN
        UPDATE `user_groups`
        SET `verified` = TRUE,
            `active` = TRUE
        WHERE `groupId` = p_group_id;

        SET v_affected_rows = ROW_COUNT(),
            v_changed_rows = 0;
    END IF;

    SELECT v_success AS success, v_affected_rows AS affectedRows, v_changed_rows AS changedRows, v_msg AS msg;
END
