DROP PROCEDURE IF EXISTS `spCreateLessonBooking`;

CREATE PROCEDURE `spCreateLessonBooking`
(
  IN p_availability_slot_id INT UNSIGNED,
  IN p_requester_user_id INT UNSIGNED,
  IN p_student_user_id INT UNSIGNED,
  IN p_note VARCHAR(1000)
)
BEGIN
  DECLARE v_tutor_user_id INT UNSIGNED DEFAULT NULL;
  DECLARE v_slot_status CHAR(1) DEFAULT NULL;
  DECLARE v_slot_start_utc DATETIME DEFAULT NULL;
  DECLARE v_slot_end_utc DATETIME DEFAULT NULL;
  DECLARE v_lesson_booking_id INT UNSIGNED DEFAULT NULL;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  SELECT
    userId,
    slotStatus,
    slotStartUtc,
    slotEndUtc
  INTO
    v_tutor_user_id,
    v_slot_status,
    v_slot_start_utc,
    v_slot_end_utc
  FROM user_tutor_availability_slot
  WHERE availabilitySlotId = p_availability_slot_id
  FOR UPDATE;

  IF v_tutor_user_id IS NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Availability slot was not found.';
  END IF;

  IF v_slot_status <> 'A' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Availability slot is no longer available.';
  END IF;

  UPDATE user_tutor_availability_slot
  SET
    slotStatus = 'B',
    updatedAt = CURRENT_TIMESTAMP
  WHERE availabilitySlotId = p_availability_slot_id
    AND slotStatus = 'A';

  IF ROW_COUNT() = 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Availability slot is no longer available.';
  END IF;

  INSERT INTO user_lesson_booking (
    availabilitySlotId,
    tutorUserId,
    requesterUserId,
    studentUserId,
    bookingStatus,
    bookedStartUtc,
    bookedEndUtc,
    note
  ) VALUES (
    p_availability_slot_id,
    v_tutor_user_id,
    p_requester_user_id,
    NULLIF(p_student_user_id, 0),
    'P',
    v_slot_start_utc,
    v_slot_end_utc,
    p_note
  );

  SET v_lesson_booking_id = LAST_INSERT_ID();

  INSERT INTO user_lesson_booking_history (
    lessonBookingId,
    bookingStatus,
    changedByUserId,
    note
  ) VALUES (
    v_lesson_booking_id,
    'P',
    p_requester_user_id,
    'Booking created'
  );

  COMMIT;

  SELECT
    v_lesson_booking_id AS lessonBookingId,
    v_tutor_user_id AS tutorUserId,
    v_slot_start_utc AS bookedStartUtc,
    v_slot_end_utc AS bookedEndUtc;
END;
