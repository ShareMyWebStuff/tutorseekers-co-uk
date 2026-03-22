ALTER TABLE `user_block_booking_request`
    DROP COLUMN `preferredEndTimeLocal`,
    DROP COLUMN `preferredStartTimeLocal`,
    DROP COLUMN `noEndDate`,
    DROP COLUMN `preferredEndDate`,
    DROP COLUMN `weekdayMask`;
