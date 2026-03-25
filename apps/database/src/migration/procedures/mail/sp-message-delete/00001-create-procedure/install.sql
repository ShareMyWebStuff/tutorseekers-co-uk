DROP PROCEDURE IF EXISTS `spMessageDelete`;

CREATE PROCEDURE `spMessageDelete`(
    IN p_msg_id INT UNSIGNED,
    IN p_user_grp_id INT UNSIGNED,
    IN p_user_acc BOOLEAN
)
BEGIN
    DECLARE v_affected_rows INT UNSIGNED DEFAULT 0;
    DECLARE v_changed_rows INT UNSIGNED DEFAULT 0;
    DECLARE v_deleted_rows INT UNSIGNED DEFAULT 0;

    DELETE FROM `message_status`
    WHERE `msgId` = p_msg_id
      AND `userGrpId` = p_user_grp_id
      AND `userAcc` = p_user_acc;

    SET v_affected_rows = ROW_COUNT(),
        v_changed_rows = 0;

    IF v_affected_rows > 0 THEN
        DELETE FROM `messages`
        WHERE `msgId` = p_msg_id
          AND `noMsgs` <= v_affected_rows;

        SET v_deleted_rows = ROW_COUNT();

        IF v_deleted_rows = 0 THEN
            UPDATE `messages`
            SET `noMsgs` = `noMsgs` - v_affected_rows
            WHERE `msgId` = p_msg_id;

            DELETE FROM `message_blocked_users`
            WHERE `msgId` = p_msg_id
              AND `blockedUserGrpId` = p_user_grp_id
              AND `blockedUserAcc` = p_user_acc;
        ELSE
            DELETE FROM `message_recipients`
            WHERE `msgId` = p_msg_id;

            DELETE FROM `message_blocked_users`
            WHERE `msgId` = p_msg_id;
        END IF;
    END IF;

    SELECT v_affected_rows AS affectedRows, v_changed_rows AS changedRows;
END
