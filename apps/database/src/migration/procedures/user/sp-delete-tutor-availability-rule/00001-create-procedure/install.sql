DROP PROCEDURE IF EXISTS `spDeleteTutorAvailabilityRule`;

CREATE PROCEDURE `spDeleteTutorAvailabilityRule`
(
  IN p_user_id INT UNSIGNED,
  IN p_availability_rule_id INT UNSIGNED
)
BEGIN
  DELETE FROM user_tutor_availability_rule
  WHERE availabilityRuleId = p_availability_rule_id
    AND userId = p_user_id;
END;
