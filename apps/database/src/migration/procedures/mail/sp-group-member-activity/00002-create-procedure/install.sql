DROP PROCEDURE IF EXISTS `spGroupMemberActivity`;

CREATE PROCEDURE `spGroupMemberActivity`(
    IN p_group_id INT UNSIGNED,
    IN p_user_id INT UNSIGNED,
    IN p_active BOOLEAN
)
BEGIN
    DECLARE v_success BOOLEAN DEFAULT TRUE;
    DECLARE v_msg VARCHAR(80) DEFAULT '';
    DECLARE v_affected_rows INT UNSIGNED DEFAULT 0;
    DECLARE v_changed_rows INT UNSIGNED DEFAULT 0;
    DECLARE v_cnt INT UNSIGNED DEFAULT 0;

    IF p_group_id IS NULL OR p_group_id < 1 THEN
        SET v_msg = 'Please enter a group id.',
            v_success = FALSE;
    END IF;

    IF v_success = TRUE AND (p_user_id IS NULL OR p_user_id < 1) THEN
        SET v_msg = 'Please enter a user id to add to the group.',
            v_success = FALSE;
    END IF;

    IF v_success = TRUE THEN
        SELECT COUNT(*)
        INTO v_cnt
        FROM `group_member`
        WHERE `groupId` = p_group_id
          AND `userId` = p_user_id;

        IF v_cnt = 0 THEN
            SET v_msg = 'User does not exist in group.',
                v_success = FALSE;
        END IF;
    END IF;

    IF v_success = TRUE THEN
        UPDATE `group_member`
        SET `active` = COALESCE(p_active, FALSE)
        WHERE `groupId` = p_group_id
          AND `userId` = p_user_id;

        SET v_affected_rows = ROW_COUNT(),
            v_changed_rows = 0;

        SELECT COUNT(*)
        INTO v_cnt
        FROM `group_member`
        WHERE `groupId` = p_group_id
          AND `active` = TRUE;

        UPDATE `user_groups`
        SET `numberOfMembers` = v_cnt
        WHERE `groupId` = p_group_id;
    END IF;

    SELECT v_success AS success, v_affected_rows AS affectedRows, v_changed_rows AS changedRows, v_msg AS msg;
END
