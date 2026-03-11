CREATE TABLE IF NOT EXISTS `user_block_booking_request` (
    `blockBookingRequestId` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `tutorUserId` INT UNSIGNED NOT NULL,
    `requesterUserId` INT UNSIGNED NOT NULL,
    `studentUserId` INT UNSIGNED NULL,
    `subjectId` INT UNSIGNED NULL,
    `subLevelId` INT UNSIGNED NULL,
    `lessonsRequested` SMALLINT UNSIGNED NOT NULL,
    `lessonDurationMinutes` SMALLINT UNSIGNED NOT NULL,
    `bookingStatus` CHAR(1) NOT NULL DEFAULT 'P',
    `preferredStartDate` DATE NULL,
    `note` VARCHAR(1500) NULL,
    `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updatedAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`blockBookingRequestId`),
    KEY `idx_user_block_booking_request_tutor_status` (`tutorUserId`, `bookingStatus`, `createdAt`),
    KEY `idx_user_block_booking_request_requester_status` (`requesterUserId`, `bookingStatus`, `createdAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
