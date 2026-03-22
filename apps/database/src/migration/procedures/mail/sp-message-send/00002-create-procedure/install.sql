DROP PROCEDURE IF EXISTS `spMessageSend`;

CREATE PROCEDURE `spMessageSend`(
    IN p_prev_msg_id INT UNSIGNED,
    IN p_user_id INT UNSIGNED,
    IN p_mailbox_id INT UNSIGNED,
    IN p_message VARCHAR(1000),
    IN p_user_grp_id INT UNSIGNED,
    IN p_user_acc BOOLEAN,
    IN p_mail_type CHAR(1),
    OUT p_msg_id INT UNSIGNED,
    OUT p_ult_id INT UNSIGNED,
    OUT p_bcc_user_id INT UNSIGNED
)
BEGIN
    DECLARE v_affected_rows INT UNSIGNED DEFAULT 0;
    DECLARE v_changed_rows INT UNSIGNED DEFAULT 0;
    DECLARE v_success BOOLEAN DEFAULT TRUE;
    DECLARE v_msg VARCHAR(100) DEFAULT 'Message created';
    DECLARE v_prev_msg_id INT UNSIGNED DEFAULT NULL;
    DECLARE v_block_count INT UNSIGNED DEFAULT 0;
    DECLARE v_sender_grp_id INT UNSIGNED DEFAULT NULL;
    DECLARE v_sender_user_acc BOOLEAN DEFAULT TRUE;

    SET p_msg_id = NULL,
        p_ult_id = NULL,
        p_bcc_user_id = NULL;

    SET v_sender_grp_id = CASE WHEN p_mailbox_id IS NOT NULL THEN p_mailbox_id ELSE p_user_id END;
    SET v_sender_user_acc = CASE WHEN p_mailbox_id IS NOT NULL THEN FALSE ELSE TRUE END;

    IF p_user_acc IS NOT NULL AND p_user_grp_id IS NOT NULL AND p_mail_type IS NOT NULL THEN
        SELECT COUNT(*)
        INTO v_block_count
        FROM `message_block`
        WHERE `userGrpId` = v_sender_grp_id
          AND `userAcc` = v_sender_user_acc
          AND `blockedUserGrpId` = p_user_grp_id
          AND `blockedUserAcc` = p_user_acc;

        IF v_block_count > 0 THEN
            SET v_msg = 'This account is not currently accepting messages.',
                v_success = FALSE;
        END IF;
    END IF;

    IF v_success = TRUE AND p_prev_msg_id IS NOT NULL THEN
        SELECT `msgId`, `ultId`
        INTO v_prev_msg_id, p_ult_id
        FROM `messages`
        WHERE `msgId` = p_prev_msg_id
        LIMIT 1;

        IF v_prev_msg_id IS NULL THEN
            SET v_msg = 'Message you are responding too does not exist.',
                v_success = FALSE;
        END IF;
    END IF;

    IF v_success = TRUE THEN
        IF p_message IS NOT NULL AND TRIM(p_message) != '' AND (p_user_id IS NOT NULL OR p_mailbox_id IS NOT NULL) THEN
            INSERT INTO `messages` (`parentId`, `ultId`, `userId`, `message`, `noMsgs`)
            VALUES (v_prev_msg_id, p_ult_id, p_user_id, TRIM(p_message), 0);

            SET p_msg_id = LAST_INSERT_ID(),
                v_affected_rows = ROW_COUNT(),
                v_changed_rows = 0;

            IF p_ult_id IS NULL THEN
                UPDATE `messages`
                SET `ultId` = p_msg_id
                WHERE `msgId` = p_msg_id;
                SET p_ult_id = p_msg_id;
            END IF;

            IF p_mailbox_id IS NOT NULL AND p_user_id IS NULL THEN
                INSERT INTO `message_recipients` (`msgId`, `userGrpId`, `userAcc`, `mailType`)
                VALUES (p_msg_id, p_mailbox_id, FALSE, 'A');
            ELSEIF p_mailbox_id IS NOT NULL AND p_user_id IS NOT NULL THEN
                INSERT INTO `message_recipients` (`msgId`, `userGrpId`, `userAcc`, `mailType`)
                VALUES (p_msg_id, p_mailbox_id, FALSE, 'S');
            ELSEIF p_user_id IS NOT NULL THEN
                INSERT INTO `message_recipients` (`msgId`, `userGrpId`, `userAcc`, `mailType`)
                VALUES (p_msg_id, p_user_id, TRUE, 'S');
            END IF;
        ELSE
            SET v_msg = 'Please enter a message or who is sending this message.',
                v_success = FALSE;
        END IF;
    END IF;

    IF v_success = TRUE THEN
        IF p_user_acc IS NOT NULL AND p_user_grp_id IS NOT NULL AND p_mail_type IS NOT NULL THEN
            INSERT INTO `message_recipients` (`msgId`, `userGrpId`, `userAcc`, `mailType`)
            VALUES (p_msg_id, p_user_grp_id, p_user_acc, p_mail_type);

            CALL `spMessagePropogateToUsers`(
                p_prev_msg_id,
                p_msg_id,
                p_ult_id,
                v_sender_grp_id,
                v_sender_user_acc,
                @success
            );

            IF @success = FALSE THEN
                SET v_msg = 'Error sending message. Maybe user is not receiving messages.';

                DELETE FROM `messages`
                WHERE `msgId` = p_msg_id;

                DELETE FROM `message_recipients`
                WHERE `msgId` = p_msg_id;
            END IF;
        ELSEIF p_prev_msg_id IS NOT NULL AND p_user_id IS NOT NULL THEN
            SELECT `userGrpId`
            INTO p_bcc_user_id
            FROM `message_recipients`
            WHERE `userGrpId` = p_user_id
              AND `userAcc` = TRUE
              AND `mailType` = 'B'
            LIMIT 1;
        END IF;
    END IF;

    SELECT
        v_success AS success,
        v_affected_rows AS affectedRows,
        v_changed_rows AS changedRows,
        p_msg_id AS msgId,
        p_ult_id AS ultId,
        p_bcc_user_id AS bccId,
        p_msg_id AS inserted_id,
        v_msg AS msg;
END
