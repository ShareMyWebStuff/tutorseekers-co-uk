ALTER TABLE `user_lesson_booking`
  ADD COLUMN `seriesOccurrenceStartUtc` DATETIME NULL AFTER `bookingStatus`;

UPDATE `user_lesson_booking`
SET `seriesOccurrenceStartUtc` = `bookedStartUtc`
WHERE `blockBookingRequestId` IS NOT NULL
  AND `seriesOccurrenceStartUtc` IS NULL;

ALTER TABLE `user_lesson_booking`
  ADD UNIQUE KEY `uq_user_lesson_booking_request_occurrence` (`blockBookingRequestId`, `seriesOccurrenceStartUtc`);
