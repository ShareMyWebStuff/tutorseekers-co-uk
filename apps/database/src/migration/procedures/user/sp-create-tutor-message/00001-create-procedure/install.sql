DROP PROCEDURE IF EXISTS `spCreateTutorMessage`;

CREATE PROCEDURE `spCreateTutorMessage`
(
  IN p_tutor_user_id INT UNSIGNED,
  IN p_requester_user_id INT UNSIGNED,
  IN p_sender_user_id INT UNSIGNED,
  IN p_message_body VARCHAR(2000)
)
BEGIN
  DECLARE v_message_thread_id INT UNSIGNED DEFAULT NULL;
  DECLARE v_tutor_account_type CHAR(1) DEFAULT NULL;
  DECLARE v_trimmed_message VARCHAR(2000) DEFAULT NULL;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  SET v_trimmed_message = NULLIF(TRIM(IFNULL(p_message_body, '')), '');

  IF p_tutor_user_id IS NULL OR p_requester_user_id IS NULL OR p_sender_user_id IS NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Tutor and sender are required.';
  END IF;

  IF p_tutor_user_id = p_requester_user_id THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'You cannot message your own tutor profile.';
  END IF;

  IF p_sender_user_id <> p_tutor_user_id AND p_sender_user_id <> p_requester_user_id THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Sender is not part of this conversation.';
  END IF;

  IF v_trimmed_message IS NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Message is required.';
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

  INSERT INTO user_tutor_message_thread (
    tutorUserId,
    requesterUserId,
    lastMessageAt
  ) VALUES (
    p_tutor_user_id,
    p_requester_user_id,
    CURRENT_TIMESTAMP
  )
  ON DUPLICATE KEY UPDATE
    lastMessageAt = CURRENT_TIMESTAMP,
    updatedAt = CURRENT_TIMESTAMP;

  SELECT messageThreadId
  INTO v_message_thread_id
  FROM user_tutor_message_thread
  WHERE tutorUserId = p_tutor_user_id
    AND requesterUserId = p_requester_user_id
  LIMIT 1
  FOR UPDATE;

  INSERT INTO user_tutor_message (
    messageThreadId,
    senderUserId,
    messageBody
  ) VALUES (
    v_message_thread_id,
    p_sender_user_id,
    v_trimmed_message
  );

  COMMIT;

  SELECT
    v_message_thread_id AS messageThreadId,
    LAST_INSERT_ID() AS messageId;
END;
