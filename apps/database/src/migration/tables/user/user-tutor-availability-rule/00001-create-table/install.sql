CREATE TABLE IF NOT EXISTS `user_tutor_availability_rule` (
    `availabilityRuleId` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `userId` INT UNSIGNED NOT NULL,
    `recurrenceType` CHAR(1) NOT NULL DEFAULT 'W',
    `weekdayMask` TINYINT UNSIGNED NOT NULL DEFAULT 0,
    `weekday` TINYINT UNSIGNED NOT NULL,
    `startTimeLocal` TIME NOT NULL,
    `endTimeLocal` TIME NOT NULL,
    `effectiveStartDate` DATE NOT NULL,
    `effectiveEndDate` DATE NULL,
    `bookingMode` CHAR(1) NOT NULL DEFAULT 'D',
    `isActive` BOOLEAN NOT NULL DEFAULT TRUE,
    `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updatedAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`availabilityRuleId`),
    KEY `idx_user_tutor_availability_rule_user_weekday` (`userId`, `weekday`),
    KEY `idx_user_tutor_availability_rule_user_active` (`userId`, `isActive`),
    KEY `idx_user_tutor_availability_rule_user_mode` (`userId`, `bookingMode`, `isActive`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
