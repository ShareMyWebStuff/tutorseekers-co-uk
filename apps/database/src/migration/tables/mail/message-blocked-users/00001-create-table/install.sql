CREATE TABLE IF NOT EXISTS `message_blocked_users` (
    `msgId` INT UNSIGNED NOT NULL,
    `ultId` INT UNSIGNED NOT NULL,
    `blockedUserGrpId` INT UNSIGNED NOT NULL,
    `blockedUserAcc` BOOLEAN NOT NULL,
    PRIMARY KEY (`msgId`, `blockedUserGrpId`, `blockedUserAcc`),
    KEY `idx_message_blocked_users_ult_id` (`ultId`),
    CONSTRAINT `fk_message_blocked_users_message`
        FOREIGN KEY (`msgId`) REFERENCES `messages` (`msgId`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
