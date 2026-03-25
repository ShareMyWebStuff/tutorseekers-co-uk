ALTER TABLE `user_block_booking_request`
    ADD COLUMN `requesterDeletedAt` DATETIME NULL AFTER `cancelledAt`,
    ADD COLUMN `tutorDeletedAt` DATETIME NULL AFTER `requesterDeletedAt`;
