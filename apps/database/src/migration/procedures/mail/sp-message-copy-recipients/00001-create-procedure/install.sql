DROP PROCEDURE IF EXISTS `spMessageCopyRecipients`;

CREATE PROCEDURE `spMessageCopyRecipients`(
    IN p_prev_msg_id INT UNSIGNED,
    IN p_reply_to_all BOOLEAN,
    IN p_msg_id INT UNSIGNED
)
BEGIN
    DECLARE v_success BOOLEAN DEFAULT FALSE;
    DECLARE v_affected_rows INT UNSIGNED DEFAULT 0;
    DECLARE v_changed_rows INT UNSIGNED DEFAULT 0;

    IF p_prev_msg_id IS NOT NULL AND p_msg_id IS NOT NULL THEN
        IF COALESCE(p_reply_to_all, FALSE) = TRUE THEN
            INSERT INTO `message_recipients` (`msgId`, `userGrpId`, `userAcc`, `mailType`)
            SELECT
                p_msg_id,
                `userGrpId`,
                `userAcc`,
                CASE WHEN `mailType` = 'S' THEN 'T' ELSE 'C' END
            FROM `message_recipients`
            WHERE `msgId` = p_prev_msg_id
              AND `mailType` != 'B';
        ELSE
            INSERT INTO `message_recipients` (`msgId`, `userGrpId`, `userAcc`, `mailType`)
            SELECT
                p_msg_id,
                `userGrpId`,
                `userAcc`,
                CASE WHEN `mailType` = 'S' THEN 'T' ELSE `mailType` END
            FROM `message_recipients`
            WHERE `msgId` = p_prev_msg_id
              AND `mailType` = 'S';
        END IF;

        SET v_success = TRUE,
            v_affected_rows = ROW_COUNT(),
            v_changed_rows = 0;
    END IF;

    SELECT v_success AS success, v_affected_rows AS affectedRows, v_changed_rows AS changedRows;
END
