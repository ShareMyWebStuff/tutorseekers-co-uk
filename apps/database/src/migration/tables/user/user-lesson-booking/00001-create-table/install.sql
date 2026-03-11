CREATE TABLE IF NOT EXISTS `user_lesson_booking` (
    `lessonBookingId` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `availabilitySlotId` INT UNSIGNED NOT NULL,
    `tutorUserId` INT UNSIGNED NOT NULL,
    `requesterUserId` INT UNSIGNED NOT NULL,
    `studentUserId` INT UNSIGNED NULL,
    `bookingStatus` CHAR(1) NOT NULL DEFAULT 'P',
    `bookedStartUtc` DATETIME NOT NULL,
    `bookedEndUtc` DATETIME NOT NULL,
    `note` VARCHAR(1000) NULL,
    `bookedAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `cancelledAt` DATETIME NULL,
    `cancelReason` VARCHAR(500) NULL,
    PRIMARY KEY (`lessonBookingId`),
    UNIQUE KEY `uq_user_lesson_booking_slot` (`availabilitySlotId`),
    KEY `idx_user_lesson_booking_tutor_status` (`tutorUserId`, `bookingStatus`, `bookedStartUtc`),
    KEY `idx_user_lesson_booking_requester_status` (`requesterUserId`, `bookingStatus`, `bookedStartUtc`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
