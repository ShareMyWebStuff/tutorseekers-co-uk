CREATE TABLE IF NOT EXISTS `user_tutor_message` (
    `messageId` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `messageThreadId` INT UNSIGNED NOT NULL,
    `senderUserId` INT UNSIGNED NOT NULL,
    `messageBody` VARCHAR(2000) NOT NULL,
    `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`messageId`),
    KEY `idx_user_tutor_message_thread` (`messageThreadId`, `createdAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
