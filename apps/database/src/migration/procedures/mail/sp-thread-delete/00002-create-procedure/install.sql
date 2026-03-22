DROP PROCEDURE IF EXISTS `spThreadDelete`;

CREATE PROCEDURE `spThreadDelete`(
    IN p_ult_id INT UNSIGNED,
    IN p_user_grp_id INT UNSIGNED,
    IN p_user_acc BOOLEAN
)
BEGIN
    DECLARE v_affected_rows INT UNSIGNED DEFAULT 0;
    DECLARE v_changed_rows INT UNSIGNED DEFAULT 0;

    DELETE
    FROM `message_status`
    WHERE `msgId` IN (
        SELECT `msgId`
        FROM `messages`
        WHERE `ultId` = p_ult_id
    )
      AND `userGrpId` = p_user_grp_id
      AND `userAcc` = p_user_acc;

    SET v_affected_rows = ROW_COUNT(),
        v_changed_rows = 0;

    CREATE TEMPORARY TABLE IF NOT EXISTS `msg_cnt` AS
    SELECT
        m.`msgId`,
        COUNT(ms.`msgId`) AS `cnt`
    FROM `messages` m
    LEFT JOIN `message_status` ms
        ON m.`msgId` = ms.`msgId`
    WHERE m.`ultId` = p_ult_id
    GROUP BY m.`msgId`;

    DELETE FROM `message_blocked_users`
    WHERE `msgId` IN (SELECT `msgId` FROM `msg_cnt`)
      AND `blockedUserGrpId` = p_user_grp_id
      AND `blockedUserAcc` = p_user_acc;

    IF EXISTS (
        SELECT *
        FROM `msg_cnt`
        WHERE `cnt` = 0
    ) THEN
        DELETE FROM `message_blocked_users`
        WHERE `msgId` IN (
            SELECT `msgId`
            FROM `msg_cnt`
            WHERE `cnt` = 0
        );

        DELETE FROM `message_recipients`
        WHERE `msgId` IN (
            SELECT `msgId`
            FROM `msg_cnt`
            WHERE `cnt` = 0
        );

        DELETE FROM `messages`
        WHERE `msgId` IN (
            SELECT `msgId`
            FROM `msg_cnt`
            WHERE `cnt` = 0
        );
    ELSE
        UPDATE `messages` m
        INNER JOIN `msg_cnt` mc
            ON m.`msgId` = mc.`msgId`
        SET m.`noMsgs` = mc.`cnt`;
    END IF;

    DROP TEMPORARY TABLE IF EXISTS `msg_cnt`;

    SELECT v_affected_rows AS affectedRows, v_changed_rows AS changedRows;
END
