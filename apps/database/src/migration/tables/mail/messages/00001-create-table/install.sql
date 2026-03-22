CREATE TABLE IF NOT EXISTS `messages` (
    `msgId` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `parentId` INT UNSIGNED NULL,
    `ultId` INT UNSIGNED NULL,
    `userId` INT UNSIGNED NULL,
    `message` VARCHAR(1000) NOT NULL,
    `noMsgs` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`msgId`),
    KEY `idx_messages_parent_id` (`parentId`),
    KEY `idx_messages_ult_id` (`ultId`),
    KEY `idx_messages_user_id` (`userId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
