ALTER TABLE `user_lesson_booking`
  MODIFY COLUMN `availabilitySlotId` INT UNSIGNED NULL,
  ADD COLUMN `blockBookingRequestId` INT UNSIGNED NULL AFTER `availabilitySlotId`,
  ADD COLUMN `lessonNotesContentJson` LONGTEXT NULL AFTER `note`,
  ADD COLUMN `homeworkContentJson` LONGTEXT NULL AFTER `lessonNotesContentJson`,
  ADD COLUMN `homeworkReviewContentJson` LONGTEXT NULL AFTER `homeworkContentJson`,
  ADD COLUMN `nextLessonContentJson` LONGTEXT NULL AFTER `homeworkReviewContentJson`,
  ADD COLUMN `paidAt` DATETIME NULL AFTER `cancelReason`,
  ADD UNIQUE KEY `uq_user_lesson_booking_request_start` (`blockBookingRequestId`, `bookedStartUtc`);
