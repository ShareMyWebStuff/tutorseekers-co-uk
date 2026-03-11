DROP PROCEDURE IF EXISTS `spUpsertTutorAvailabilityOverride`;

CREATE PROCEDURE `spUpsertTutorAvailabilityOverride`
(
  IN p_user_id INT UNSIGNED,
  IN p_availability_override_id INT UNSIGNED,
  IN p_start_at_utc DATETIME,
  IN p_end_at_utc DATETIME,
  IN p_note VARCHAR(200)
)
BEGIN
  IF p_availability_override_id IS NULL OR p_availability_override_id = 0 THEN
    INSERT INTO user_tutor_availability_override (
      userId,
      startAtUtc,
      endAtUtc,
      note
    ) VALUES (
      p_user_id,
      p_start_at_utc,
      p_end_at_utc,
      p_note
    );
  ELSE
    UPDATE user_tutor_availability_override
    SET
      startAtUtc = p_start_at_utc,
      endAtUtc = p_end_at_utc,
      note = p_note,
      updatedAt = CURRENT_TIMESTAMP
    WHERE availabilityOverrideId = p_availability_override_id
      AND userId = p_user_id;
  END IF;
END;
