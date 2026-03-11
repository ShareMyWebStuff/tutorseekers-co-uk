DROP PROCEDURE IF EXISTS `spUpsertTutorAvailabilitySetting`;

CREATE PROCEDURE `spUpsertTutorAvailabilitySetting`
(
  IN p_user_id INT UNSIGNED,
  IN p_time_zone VARCHAR(64),
  IN p_slot_duration_minutes SMALLINT UNSIGNED
)
BEGIN
  INSERT INTO user_tutor_availability_setting (
    userId,
    timeZone,
    slotDurationMinutes
  ) VALUES (
    p_user_id,
    p_time_zone,
    p_slot_duration_minutes
  )
  ON DUPLICATE KEY UPDATE
    timeZone = VALUES(timeZone),
    slotDurationMinutes = VALUES(slotDurationMinutes),
    updatedAt = CURRENT_TIMESTAMP;
END;
