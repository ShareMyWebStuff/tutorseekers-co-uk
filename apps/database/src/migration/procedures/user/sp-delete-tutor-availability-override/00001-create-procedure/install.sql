DROP PROCEDURE IF EXISTS `spDeleteTutorAvailabilityOverride`;

CREATE PROCEDURE `spDeleteTutorAvailabilityOverride`
(
  IN p_user_id INT UNSIGNED,
  IN p_availability_override_id INT UNSIGNED
)
BEGIN
  DELETE FROM user_tutor_availability_override
  WHERE availabilityOverrideId = p_availability_override_id
    AND userId = p_user_id;
END;
