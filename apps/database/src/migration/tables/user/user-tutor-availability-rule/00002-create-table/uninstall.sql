ALTER TABLE user_tutor_availability_rule
    DROP KEY idx_user_tutor_availability_rule_user_mode,
    MODIFY effectiveStartDate DATE NULL,
    DROP COLUMN bookingMode,
    DROP COLUMN weekdayMask,
    DROP COLUMN recurrenceType;
