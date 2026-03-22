DROP PROCEDURE IF EXISTS `spMessageAddRecipient`;

CREATE PROCEDURE `spMessageAddRecipient`(
    IN p_bcc_user_id INT UNSIGNED,
    IN p_msg_id INT UNSIGNED,
    IN p_user_grp_id INT UNSIGNED,
    IN p_user_acc BOOLEAN,
    IN p_mail_type CHAR(1)
)
BEGIN
    DECLARE v_success BOOLEAN DEFAULT TRUE;
    DECLARE v_msg VARCHAR(1000) DEFAULT 'Recipient added.';
    DECLARE v_affected_rows INT UNSIGNED DEFAULT 0;
    DECLARE v_changed_rows INT UNSIGNED DEFAULT 0;

    IF p_bcc_user_id IS NOT NULL THEN
        SET v_success = FALSE,
            v_msg = "Sorry you cannot set recipients on a message you were bcc'ed on.";
    END IF;

    IF v_success = TRUE AND p_msg_id IS NOT NULL THEN
        INSERT INTO `message_recipients` (`msgId`, `userGrpId`, `userAcc`, `mailType`)
        VALUES (p_msg_id, p_user_grp_id, COALESCE(p_user_acc, TRUE), p_mail_type);
        SET v_affected_rows = ROW_COUNT(),
            v_changed_rows = 0;
    ELSEIF v_success = TRUE THEN
        SET v_success = FALSE;
    END IF;

    SELECT v_success AS success, v_msg AS msg, v_affected_rows AS affectedRows, v_changed_rows AS changedRows;
END
