CREATE TABLE IF NOT EXISTS `user_lesson_homework_message` (
    `homeworkMessageId` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `lessonBookingId` INT UNSIGNED NOT NULL,
    `authorUserId` INT UNSIGNED NOT NULL,
    `message` VARCHAR(2000) NOT NULL,
    `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updatedAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`homeworkMessageId`),
    KEY `idx_user_lesson_homework_message_lesson` (`lessonBookingId`, `createdAt`, `homeworkMessageId`),
    KEY `idx_user_lesson_homework_message_author` (`authorUserId`, `createdAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
