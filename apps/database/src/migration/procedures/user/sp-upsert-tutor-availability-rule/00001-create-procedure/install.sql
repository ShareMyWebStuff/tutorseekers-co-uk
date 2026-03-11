DROP PROCEDURE IF EXISTS `spUpsertTutorAvailabilityRule`;

CREATE PROCEDURE `spUpsertTutorAvailabilityRule`
(
  IN p_user_id INT UNSIGNED,
  IN p_availability_rule_id INT UNSIGNED,
  IN p_weekday TINYINT UNSIGNED,
  IN p_start_time_local TIME,
  IN p_end_time_local TIME,
  IN p_effective_start_date DATE,
  IN p_effective_end_date DATE,
  IN p_is_active BOOLEAN
)
BEGIN
  IF p_availability_rule_id IS NULL OR p_availability_rule_id = 0 THEN
    INSERT INTO user_tutor_availability_rule (
      userId,
      weekday,
      startTimeLocal,
      endTimeLocal,
      effectiveStartDate,
      effectiveEndDate,
      isActive
    ) VALUES (
      p_user_id,
      p_weekday,
      p_start_time_local,
      p_end_time_local,
      p_effective_start_date,
      p_effective_end_date,
      p_is_active
    );
  ELSE
    UPDATE user_tutor_availability_rule
    SET
      weekday = p_weekday,
      startTimeLocal = p_start_time_local,
      endTimeLocal = p_end_time_local,
      effectiveStartDate = p_effective_start_date,
      effectiveEndDate = p_effective_end_date,
      isActive = p_is_active,
      updatedAt = CURRENT_TIMESTAMP
    WHERE availabilityRuleId = p_availability_rule_id
      AND userId = p_user_id;
  END IF;
END;
