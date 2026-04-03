ALTER TABLE `user_lesson_booking`
  DROP INDEX `uq_user_lesson_booking_request_start`,
  DROP COLUMN `paidAt`,
  DROP COLUMN `nextLessonContentJson`,
  DROP COLUMN `homeworkReviewContentJson`,
  DROP COLUMN `homeworkContentJson`,
  DROP COLUMN `lessonNotesContentJson`,
  DROP COLUMN `blockBookingRequestId`,
  MODIFY COLUMN `availabilitySlotId` INT UNSIGNED NOT NULL;
