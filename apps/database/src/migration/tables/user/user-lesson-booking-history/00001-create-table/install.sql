CREATE TABLE IF NOT EXISTS `user_lesson_booking_history` (
    `lessonBookingHistoryId` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `lessonBookingId` INT UNSIGNED NOT NULL,
    `bookingStatus` CHAR(1) NOT NULL,
    `changedByUserId` INT UNSIGNED NULL,
    `note` VARCHAR(500) NULL,
    `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`lessonBookingHistoryId`),
    KEY `idx_user_lesson_booking_history_booking` (`lessonBookingId`, `createdAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
