DROP PROCEDURE IF EXISTS `spGroupActivity`;

CREATE PROCEDURE `spGroupActivity`(
    IN p_group_id INT UNSIGNED,
    IN p_activity BOOLEAN
)
BEGIN
    DECLARE v_success BOOLEAN DEFAULT TRUE;
    DECLARE v_msg VARCHAR(80) DEFAULT 'Group activity set.';
    DECLARE v_affected_rows INT UNSIGNED DEFAULT 0;
    DECLARE v_changed_rows INT UNSIGNED DEFAULT 0;
    DECLARE v_verified BOOLEAN DEFAULT FALSE;

    IF p_group_id IS NULL OR p_group_id < 1 THEN
        SET v_msg = 'Please enter a group id.',
            v_success = FALSE;
    END IF;

    IF v_success = TRUE THEN
        SELECT `verified`
        INTO v_verified
        FROM `user_groups`
        WHERE `groupId` = p_group_id
        LIMIT 1;

        IF ROW_COUNT() = 0 THEN
            SET v_msg = 'This group does not exist.',
                v_success = FALSE;
        ELSEIF v_verified = FALSE THEN
            SET v_msg = 'The group needs to be verified by admin.',
                v_success = FALSE;
        END IF;
    END IF;

    IF v_success = TRUE THEN
        UPDATE `user_groups`
        SET `active` = COALESCE(p_activity, FALSE)
        WHERE `groupId` = p_group_id;

        SET v_affected_rows = ROW_COUNT(),
            v_changed_rows = 0;
    END IF;

    SELECT v_success AS success, v_affected_rows AS affectedRows, v_changed_rows AS changedRows, v_msg AS msg;
END
