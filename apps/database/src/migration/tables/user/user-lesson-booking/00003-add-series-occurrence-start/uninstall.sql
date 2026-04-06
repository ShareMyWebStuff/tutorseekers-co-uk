ALTER TABLE `user_lesson_booking`
  DROP INDEX `uq_user_lesson_booking_request_occurrence`,
  DROP COLUMN `seriesOccurrenceStartUtc`;
