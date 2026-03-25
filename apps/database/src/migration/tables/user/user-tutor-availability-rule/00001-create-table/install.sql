ALTER TABLE user_tutor_availability_rule
    ADD COLUMN recurrenceType CHAR(1) NOT NULL DEFAULT 'W' AFTER userId,
    ADD COLUMN weekdayMask TINYINT UNSIGNED NOT NULL DEFAULT 0 AFTER recurrenceType,
    ADD COLUMN bookingMode CHAR(1) NOT NULL DEFAULT 'D' AFTER effectiveEndDate;

UPDATE user_tutor_availability_rule
SET
    recurrenceType = 'W',
    weekdayMask = CASE weekday
        WHEN 0 THEN 1
        WHEN 1 THEN 2
        WHEN 2 THEN 4
        WHEN 3 THEN 8
        WHEN 4 THEN 16
        WHEN 5 THEN 32
        WHEN 6 THEN 64
        ELSE 0
    END,
    bookingMode = 'D',
    effectiveStartDate = COALESCE(effectiveStartDate, DATE(createdAt));

ALTER TABLE user_tutor_availability_rule
    MODIFY effectiveStartDate DATE NOT NULL,
    ADD KEY idx_user_tutor_availability_rule_user_mode (userId, bookingMode, isActive);
