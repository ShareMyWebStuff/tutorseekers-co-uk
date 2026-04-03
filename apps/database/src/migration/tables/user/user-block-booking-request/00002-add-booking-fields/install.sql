ALTER TABLE `user_block_booking_request`
  ADD COLUMN `bookingName` VARCHAR(50) NULL AFTER `note`,
  ADD COLUMN `bookingOverviewContentJson` LONGTEXT NULL AFTER `bookingName`,
  ADD COLUMN `courseRequirementsContentJson` LONGTEXT NULL AFTER `bookingOverviewContentJson`,
  ADD COLUMN `lessonsGeneratedUntilDate` DATE NULL AFTER `courseRequirementsContentJson`;
