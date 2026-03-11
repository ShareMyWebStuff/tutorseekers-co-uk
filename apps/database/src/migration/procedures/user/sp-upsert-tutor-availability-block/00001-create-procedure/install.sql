DROP PROCEDURE IF EXISTS `spUpsertTutorAvailabilityBlock`;

CREATE PROCEDURE `spUpsertTutorAvailabilityBlock`
(
  IN p_user_id INT UNSIGNED,
  IN p_availability_block_id INT UNSIGNED,
  IN p_start_at_utc DATETIME,
  IN p_end_at_utc DATETIME
)
BEGIN
  IF p_availability_block_id IS NULL OR p_availability_block_id = 0 THEN
    INSERT INTO user_tutor_availability_block (
      userId,
      startAtUtc,
      endAtUtc
    ) VALUES (
      p_user_id,
      p_start_at_utc,
      p_end_at_utc
    );
  ELSE
    UPDATE user_tutor_availability_block
    SET
      startAtUtc = p_start_at_utc,
      endAtUtc = p_end_at_utc,
      updatedAt = CURRENT_TIMESTAMP
    WHERE availabilityBlockId = p_availability_block_id
      AND userId = p_user_id;
  END IF;
END;
