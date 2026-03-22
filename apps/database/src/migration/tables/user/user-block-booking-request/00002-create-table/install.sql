ALTER TABLE `user_block_booking_request`
    ADD COLUMN `weekdayMask` TINYINT UNSIGNED NOT NULL DEFAULT 0 AFTER `lessonDurationMinutes`,
    ADD COLUMN `preferredEndDate` DATE NULL AFTER `preferredStartDate`,
    ADD COLUMN `noEndDate` TINYINT(1) NOT NULL DEFAULT 0 AFTER `preferredEndDate`,
    ADD COLUMN `preferredStartTimeLocal` CHAR(5) NULL AFTER `noEndDate`,
    ADD COLUMN `preferredEndTimeLocal` CHAR(5) NULL AFTER `preferredStartTimeLocal`;
