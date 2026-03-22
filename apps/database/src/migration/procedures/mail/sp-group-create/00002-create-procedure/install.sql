DROP PROCEDURE IF EXISTS `spGroupCreate`;

CREATE PROCEDURE `spGroupCreate`(
    IN p_group_owner_id INT UNSIGNED,
    IN p_group_name VARCHAR(50),
    IN p_mailbox BOOLEAN,
    IN p_admin BOOLEAN,
    OUT p_group_id INT UNSIGNED
)
BEGIN
    DECLARE v_success BOOLEAN DEFAULT TRUE;
    DECLARE v_msg VARCHAR(80) DEFAULT 'Group created.';
    DECLARE v_affected_rows INT UNSIGNED DEFAULT 0;
    DECLARE v_changed_rows INT UNSIGNED DEFAULT 0;

    SET p_group_id = NULL;

    IF p_group_owner_id IS NULL OR p_group_owner_id < 1 THEN
        SET v_msg = 'Please enter a group owner id.',
            v_success = FALSE;
    END IF;

    IF v_success = TRUE AND (p_group_name IS NULL OR TRIM(p_group_name) = '') THEN
        SET v_msg = 'Please enter a name for the group.',
            v_success = FALSE;
    END IF;

    IF v_success = TRUE THEN
        INSERT INTO `user_groups` (
            `groupOwnerUserId`,
            `groupName`,
            `numberOfMembers`,
            `mailbox`,
            `active`,
            `verified`,
            `verifiedByUserId`
        ) VALUES (
            p_group_owner_id,
            TRIM(p_group_name),
            0,
            COALESCE(p_mailbox, FALSE),
            TRUE,
            TRUE,
            CASE WHEN COALESCE(p_admin, FALSE) THEN p_group_owner_id ELSE NULL END
        );

        SET p_group_id = LAST_INSERT_ID(),
            v_affected_rows = ROW_COUNT(),
            v_changed_rows = 0;

        IF p_group_id IS NOT NULL THEN
            IF COALESCE(p_admin, FALSE) = FALSE THEN
                UPDATE `user_verifications`
                SET `outstanding` = TRUE,
                    `groupName` = TRUE
                WHERE `userId` = p_group_owner_id;
            END IF;

            INSERT INTO `messages_unseen` (
                `user_grp_id`,
                `user_acc`,
                `no_messages`,
                `no_profile_visits`,
                `no_favourites`,
                `reload_profile`
            ) VALUES (p_group_id, FALSE, 0, 0, 0, FALSE)
            ON DUPLICATE KEY UPDATE `user_grp_id` = VALUES(`user_grp_id`);
        END IF;
    END IF;

    SELECT v_success AS success, p_group_id AS groupId, v_affected_rows AS affectedRows, v_changed_rows AS changedRows, v_msg AS msg;
END
