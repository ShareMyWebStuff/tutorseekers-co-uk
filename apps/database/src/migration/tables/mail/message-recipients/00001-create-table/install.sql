CREATE TABLE IF NOT EXISTS `message_recipients` (
    `recipientId` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `msgId` INT UNSIGNED NOT NULL,
    `userGrpId` INT UNSIGNED NOT NULL,
    `userAcc` BOOLEAN NOT NULL,
    `mailType` CHAR(1) NOT NULL,
    `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`recipientId`),
    KEY `idx_message_recipients_msg_id` (`msgId`),
    KEY `idx_message_recipients_user_grp_id` (`userGrpId`, `userAcc`),
    CONSTRAINT `fk_message_recipients_message`
        FOREIGN KEY (`msgId`) REFERENCES `messages` (`msgId`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
