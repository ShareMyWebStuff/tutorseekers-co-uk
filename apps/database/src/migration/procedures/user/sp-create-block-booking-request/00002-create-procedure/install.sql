DROP PROCEDURE IF EXISTS `spCreateBlockBookingRequest`;

CREATE PROCEDURE `spCreateBlockBookingRequest`
(
  IN p_tutor_user_id INT UNSIGNED,
  IN p_requester_user_id INT UNSIGNED,
  IN p_student_user_id INT UNSIGNED,
  IN p_subject_id INT UNSIGNED,
  IN p_sub_level_id INT UNSIGNED,
  IN p_lessons_requested SMALLINT UNSIGNED,
  IN p_lesson_duration_minutes SMALLINT UNSIGNED,
  IN p_preferred_start_date DATE,
  IN p_preferred_end_date DATE,
  IN p_no_end_date TINYINT(1),
  IN p_weekday_mask TINYINT UNSIGNED,
  IN p_preferred_start_time_local CHAR(5),
  IN p_preferred_end_time_local CHAR(5),
  IN p_note VARCHAR(1500)
)
BEGIN
  DECLARE v_tutor_account_type CHAR(1) DEFAULT NULL;
  DECLARE v_block_booking_request_id INT UNSIGNED DEFAULT NULL;
  DECLARE v_trimmed_note VARCHAR(1500) DEFAULT NULL;
  DECLARE v_no_end_date TINYINT(1) DEFAULT 0;
  DECLARE v_start_time_local CHAR(5) DEFAULT NULL;
  DECLARE v_end_time_local CHAR(5) DEFAULT NULL;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  SET v_trimmed_note = NULLIF(TRIM(IFNULL(p_note, '')), '');
  SET v_no_end_date = IFNULL(p_no_end_date, 0);
  SET v_start_time_local = NULLIF(TRIM(IFNULL(p_preferred_start_time_local, '')), '');
  SET v_end_time_local = NULLIF(TRIM(IFNULL(p_preferred_end_time_local, '')), '');

  IF p_tutor_user_id IS NULL OR p_requester_user_id IS NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Tutor and requester are required.';
  END IF;

  IF p_tutor_user_id = p_requester_user_id THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'You cannot create a block booking for your own tutor profile.';
  END IF;

  IF p_lessons_requested IS NULL OR p_lessons_requested = 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'At least one lesson is required.';
  END IF;

  IF p_lesson_duration_minutes IS NULL OR p_lesson_duration_minutes = 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Lesson duration is required.';
  END IF;

  IF p_preferred_start_date IS NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Preferred start date is required.';
  END IF;

  IF v_no_end_date = 0 AND p_preferred_end_date IS NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Preferred end date is required unless no end date is selected.';
  END IF;

  SELECT accountType
  INTO v_tutor_account_type
  FROM user
  WHERE userId = p_tutor_user_id
  LIMIT 1;

  IF v_tutor_account_type IS NULL OR v_tutor_account_type <> 'T' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Tutor record could not be found.';
  END IF;

  START TRANSACTION;

  INSERT INTO user_block_booking_request (
    tutorUserId,
    requesterUserId,
    studentUserId,
    subjectId,
    subLevelId,
    lessonsRequested,
    lessonDurationMinutes,
    weekdayMask,
    bookingStatus,
    preferredStartDate,
    preferredEndDate,
    noEndDate,
    preferredStartTimeLocal,
    preferredEndTimeLocal,
    note
  ) VALUES (
    p_tutor_user_id,
    p_requester_user_id,
    NULLIF(p_student_user_id, 0),
    NULLIF(p_subject_id, 0),
    NULLIF(p_sub_level_id, 0),
    p_lessons_requested,
    p_lesson_duration_minutes,
    IFNULL(p_weekday_mask, 0),
    'P',
    p_preferred_start_date,
    CASE
      WHEN v_no_end_date = 1 THEN NULL
      ELSE p_preferred_end_date
    END,
    v_no_end_date,
    v_start_time_local,
    v_end_time_local,
    v_trimmed_note
  );

  SET v_block_booking_request_id = LAST_INSERT_ID();

  INSERT INTO user_block_booking_request_history (
    blockBookingRequestId,
    bookingStatus,
    changedByUserId,
    note
  ) VALUES (
    v_block_booking_request_id,
    'P',
    p_requester_user_id,
    'Block booking request created'
  );

  COMMIT;

  SELECT
    v_block_booking_request_id AS blockBookingRequestId,
    p_tutor_user_id AS tutorUserId,
    p_requester_user_id AS requesterUserId;
END;
