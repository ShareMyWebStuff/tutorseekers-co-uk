DROP PROCEDURE IF EXISTS `spDeleteTutorAvailabilityBlock`;

CREATE PROCEDURE `spDeleteTutorAvailabilityBlock`
(
  IN p_user_id INT UNSIGNED,
  IN p_availability_block_id INT UNSIGNED
)
BEGIN
  DELETE FROM user_tutor_availability_block
  WHERE availabilityBlockId = p_availability_block_id
    AND userId = p_user_id;
END;
