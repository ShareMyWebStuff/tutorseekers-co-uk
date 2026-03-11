CREATE TABLE IF NOT EXISTS `user_block_booking_request_history` (
    `blockBookingRequestHistoryId` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `blockBookingRequestId` INT UNSIGNED NOT NULL,
    `bookingStatus` CHAR(1) NOT NULL,
    `changedByUserId` INT UNSIGNED NULL,
    `note` VARCHAR(500) NULL,
    `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`blockBookingRequestHistoryId`),
    KEY `idx_user_block_booking_request_history_request` (`blockBookingRequestId`, `createdAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
