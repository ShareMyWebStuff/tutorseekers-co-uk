CREATE TABLE IF NOT EXISTS `user_block_booking_request_message` (
    `blockBookingRequestMessageId` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `blockBookingRequestId` INT UNSIGNED NOT NULL,
    `senderUserId` INT UNSIGNED NOT NULL,
    `messageBody` VARCHAR(2000) NOT NULL,
    `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`blockBookingRequestMessageId`),
    KEY `idx_user_block_booking_request_message_request` (`blockBookingRequestId`, `createdAt`),
    KEY `idx_user_block_booking_request_message_sender` (`senderUserId`, `createdAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
