DROP PROCEDURE IF EXISTS `spMessagePropogateToUsers`;

CREATE PROCEDURE `spMessagePropogateToUsers`(
    IN p_prev_msg_id INT UNSIGNED,
    IN p_msg_id INT UNSIGNED,
    IN p_ult_id INT UNSIGNED,
    IN p_from_user_grp_id INT UNSIGNED,
    IN p_from_user_acc BOOLEAN,
    OUT p_success BOOLEAN
)
BEGIN
    DECLARE v_affected_rows INT UNSIGNED DEFAULT 0;
    DECLARE v_changed_rows INT UNSIGNED DEFAULT 0;
    DECLARE v_success BOOLEAN DEFAULT FALSE;
    DECLARE v_msg VARCHAR(100) DEFAULT '';

    DELETE FROM `message_blocked_users`
    WHERE `msgId` = p_msg_id;

    IF p_prev_msg_id IS NOT NULL THEN
        INSERT INTO `message_blocked_users` (`msgId`, `ultId`, `blockedUserGrpId`, `blockedUserAcc`)
        SELECT p_msg_id, `ultId`, `blockedUserGrpId`, `blockedUserAcc`
        FROM `message_blocked_users`
        WHERE `msgId` = p_prev_msg_id;
    END IF;

    INSERT INTO `message_blocked_users` (`msgId`, `ultId`, `blockedUserGrpId`, `blockedUserAcc`)
    SELECT p_msg_id, p_ult_id, a.`userGrpId`, a.`userAcc`
    FROM (
        SELECT mr.`userGrpId`, TRUE AS `userAcc`
        FROM `message_recipients` mr
        WHERE mr.`msgId` = p_msg_id
          AND mr.`userAcc` = TRUE
          AND mr.`mailType` IN ('T', 'C', 'B')

        UNION

        SELECT mr.`userGrpId`, mr.`userAcc`
        FROM `message_recipients` mr
        INNER JOIN `user_groups` g
            ON mr.`userGrpId` = g.`groupId`
           AND g.`mailbox` = TRUE
           AND g.`verified` = TRUE
           AND g.`active` = TRUE
        WHERE mr.`msgId` = p_msg_id
          AND mr.`userAcc` = FALSE
          AND mr.`mailType` IN ('T', 'C', 'B')

        UNION

        SELECT gm.`userId`, TRUE
        FROM `message_recipients` mr
        INNER JOIN `user_groups` g
            ON mr.`userGrpId` = g.`groupId`
           AND g.`mailbox` = FALSE
           AND g.`verified` = TRUE
           AND g.`active` = TRUE
        INNER JOIN `group_member` gm
            ON mr.`userGrpId` = gm.`groupId`
           AND gm.`active` = TRUE
           AND (p_from_user_grp_id IS NULL OR p_from_user_grp_id != gm.`userId`)
        WHERE mr.`msgId` = p_msg_id
          AND mr.`userAcc` = FALSE
          AND mr.`mailType` IN ('T', 'C', 'B')
    ) a
    INNER JOIN `message_block` b
        ON b.`userGrpId` = p_from_user_grp_id
       AND b.`userAcc` = p_from_user_acc
       AND b.`blockedUserGrpId` = a.`userGrpId`
       AND b.`blockedUserAcc` = a.`userAcc`
    LEFT JOIN `message_blocked_users` bu
        ON bu.`msgId` = p_msg_id
       AND bu.`blockedUserGrpId` = a.`userGrpId`
       AND bu.`blockedUserAcc` = a.`userAcc`
    WHERE bu.`msgId` IS NULL;

    IF p_msg_id IS NOT NULL THEN
        DELETE FROM `message_status`
        WHERE `msgId` = p_msg_id;

        INSERT INTO `message_status` (`msgId`, `userGrpId`, `userAcc`, `sentReceived`, `msgRead`, `replyToAll`)
        SELECT
            p_msg_id,
            a.`userGrpId`,
            a.`userAcc`,
            a.`sentReceived`,
            a.`msgRead`,
            a.`replyToAll`
        FROM (
            SELECT
                mr.`msgId`,
                mr.`userGrpId`,
                TRUE AS `userAcc`,
                CASE WHEN mr.`mailType` = 'S' THEN 'S' ELSE 'R' END AS `sentReceived`,
                CASE WHEN mr.`mailType` = 'S' THEN TRUE ELSE FALSE END AS `msgRead`,
                CASE WHEN mr.`mailType` = 'B' THEN FALSE ELSE TRUE END AS `replyToAll`
            FROM `message_recipients` mr
            WHERE mr.`msgId` = p_msg_id
              AND mr.`userAcc` = TRUE
              AND mr.`mailType` IN ('T', 'C', 'B')

            UNION

            SELECT
                mr.`msgId`,
                mr.`userGrpId`,
                FALSE,
                CASE WHEN mr.`mailType` = 'S' THEN 'S' ELSE 'R' END,
                CASE WHEN mr.`mailType` = 'S' THEN TRUE ELSE FALSE END,
                CASE WHEN mr.`mailType` = 'B' THEN FALSE ELSE TRUE END
            FROM `message_recipients` mr
            INNER JOIN `user_groups` g
                ON mr.`userGrpId` = g.`groupId`
               AND g.`mailbox` = TRUE
               AND g.`verified` = TRUE
               AND g.`active` = TRUE
            WHERE mr.`msgId` = p_msg_id
              AND mr.`userAcc` = FALSE
              AND mr.`mailType` IN ('T', 'C', 'B')

            UNION

            SELECT
                mr.`msgId`,
                gm.`userId`,
                TRUE,
                CASE WHEN mr.`mailType` = 'S' THEN 'S' ELSE 'R' END,
                CASE WHEN mr.`mailType` = 'S' THEN TRUE ELSE FALSE END,
                CASE WHEN mr.`mailType` = 'B' THEN FALSE ELSE TRUE END
            FROM `message_recipients` mr
            INNER JOIN `user_groups` g
                ON mr.`userGrpId` = g.`groupId`
               AND g.`mailbox` = FALSE
               AND g.`verified` = TRUE
               AND g.`active` = TRUE
            INNER JOIN `group_member` gm
                ON mr.`userGrpId` = gm.`groupId`
               AND gm.`active` = TRUE
               AND (p_from_user_grp_id IS NULL OR p_from_user_grp_id != gm.`userId`)
            WHERE mr.`msgId` = p_msg_id
              AND mr.`userAcc` = FALSE
              AND mr.`mailType` IN ('T', 'C', 'B')
        ) a
        LEFT JOIN `message_blocked_users` b
            ON b.`msgId` = p_msg_id
           AND b.`blockedUserGrpId` = a.`userGrpId`
           AND b.`blockedUserAcc` = a.`userAcc`
        WHERE b.`msgId` IS NULL
          AND NOT (a.`userGrpId` = p_from_user_grp_id AND a.`userAcc` = p_from_user_acc);

        SET v_success = TRUE,
            v_affected_rows = ROW_COUNT(),
            v_changed_rows = 0;

        IF v_affected_rows = 0 THEN
            SET v_msg = 'Message did not send due to no recipients accepting message.',
                v_success = FALSE;
        ELSE
            INSERT INTO `message_status` (`msgId`, `userGrpId`, `userAcc`, `sentReceived`, `msgRead`, `replyToAll`)
            SELECT `msgId`, `userGrpId`, `userAcc`, `mailType`, TRUE, TRUE
            FROM `message_recipients`
            WHERE `msgId` = p_msg_id
              AND `mailType` = 'S';

            SET @send_cnt = ROW_COUNT();

            UPDATE `messages`
            SET `noMsgs` = v_affected_rows + @send_cnt
            WHERE `msgId` = p_msg_id;

            UPDATE `messages_unseen` mu
            INNER JOIN `message_status` ms
                ON mu.`user_grp_id` = ms.`userGrpId`
               AND mu.`user_acc` = ms.`userAcc`
            SET mu.`no_messages` = mu.`no_messages` + 1
            WHERE ms.`msgId` = p_msg_id
              AND ms.`sentReceived` = 'R';
        END IF;
    END IF;

    SET p_success = v_success;

    SELECT v_success AS success, v_affected_rows AS affectedRows, v_changed_rows AS changedRows, v_msg AS msg;
END
