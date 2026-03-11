CREATE TABLE IF NOT EXISTS `user_tutor_message_thread` (
    `messageThreadId` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `tutorUserId` INT UNSIGNED NOT NULL,
    `requesterUserId` INT UNSIGNED NOT NULL,
    `lastMessageAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updatedAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`messageThreadId`),
    UNIQUE KEY `uq_user_tutor_message_thread_pair` (`tutorUserId`, `requesterUserId`),
    KEY `idx_user_tutor_message_thread_tutor` (`tutorUserId`, `lastMessageAt`),
    KEY `idx_user_tutor_message_thread_requester` (`requesterUserId`, `lastMessageAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
