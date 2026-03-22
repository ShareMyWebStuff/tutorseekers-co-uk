CREATE TABLE IF NOT EXISTS `message_status` (
    `msgId` INT UNSIGNED NOT NULL,
    `userGrpId` INT UNSIGNED NOT NULL,
    `userAcc` BOOLEAN NOT NULL,
    `sentReceived` CHAR(1) NOT NULL,
    `msgRead` BOOLEAN NOT NULL DEFAULT FALSE,
    `replyToAll` BOOLEAN NOT NULL DEFAULT TRUE,
    `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`userGrpId`, `userAcc`, `msgId`, `sentReceived`),
    KEY `idx_message_status_msg_id` (`msgId`),
    CONSTRAINT `fk_message_status_message`
        FOREIGN KEY (`msgId`) REFERENCES `messages` (`msgId`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
