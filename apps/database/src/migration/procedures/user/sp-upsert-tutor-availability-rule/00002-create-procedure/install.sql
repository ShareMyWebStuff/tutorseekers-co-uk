DROP PROCEDURE IF EXISTS `spUpsertTutorAvailabilityRule`;

CREATE PROCEDURE `spUpsertTutorAvailabilityRule`
(
  IN p_user_id INT UNSIGNED,
  IN p_availability_rule_id INT UNSIGNED,
  IN p_recurrence_type CHAR(1),
  IN p_weekday_mask TINYINT UNSIGNED,
  IN p_start_time_local TIME,
  IN p_end_time_local TIME,
  IN p_effective_start_date DATE,
  IN p_effective_end_date DATE,
  IN p_booking_mode CHAR(1),
  IN p_is_active BOOLEAN
)
BEGIN
  DECLARE v_recurrence_type CHAR(1) DEFAULT UPPER(TRIM(IFNULL(p_recurrence_type, 'W')));
  DECLARE v_weekday_mask TINYINT UNSIGNED DEFAULT IFNULL(p_weekday_mask, 0);
  DECLARE v_booking_mode CHAR(1) DEFAULT UPPER(TRIM(IFNULL(p_booking_mode, 'D')));
  DECLARE v_weekday TINYINT UNSIGNED DEFAULT 1;

  IF v_recurrence_type NOT IN ('O', 'D', 'W', 'M', 'Y') THEN
    SET v_recurrence_type = 'W';
  END IF;

  IF v_booking_mode NOT IN ('D', 'M') THEN
    SET v_booking_mode = 'D';
  END IF;

  IF v_weekday_mask = 0 THEN
    SET v_weekday_mask = 2;
  END IF;

  SET v_weekday = CASE
    WHEN (v_weekday_mask & 2) > 0 THEN 1
    WHEN (v_weekday_mask & 4) > 0 THEN 2
    WHEN (v_weekday_mask & 8) > 0 THEN 3
    WHEN (v_weekday_mask & 16) > 0 THEN 4
    WHEN (v_weekday_mask & 32) > 0 THEN 5
    WHEN (v_weekday_mask & 64) > 0 THEN 6
    WHEN (v_weekday_mask & 1) > 0 THEN 0
    ELSE 1
  END;

  IF p_availability_rule_id IS NULL OR p_availability_rule_id = 0 THEN
    INSERT INTO user_tutor_availability_rule (
      userId,
      recurrenceType,
      weekdayMask,
      weekday,
      startTimeLocal,
      endTimeLocal,
      effectiveStartDate,
      effectiveEndDate,
      bookingMode,
      isActive
    ) VALUES (
      p_user_id,
      v_recurrence_type,
      v_weekday_mask,
      v_weekday,
      p_start_time_local,
      p_end_time_local,
      p_effective_start_date,
      p_effective_end_date,
      v_booking_mode,
      p_is_active
    );
  ELSE
    UPDATE user_tutor_availability_rule
    SET
      recurrenceType = v_recurrence_type,
      weekdayMask = v_weekday_mask,
      weekday = v_weekday,
      startTimeLocal = p_start_time_local,
      endTimeLocal = p_end_time_local,
      effectiveStartDate = p_effective_start_date,
      effectiveEndDate = p_effective_end_date,
      bookingMode = v_booking_mode,
      isActive = p_is_active,
      updatedAt = CURRENT_TIMESTAMP
    WHERE availabilityRuleId = p_availability_rule_id
      AND userId = p_user_id;
  END IF;
END;
