CREATE TABLE IF NOT EXISTS `user_tutor_availability_rule` (
    `availabilityRuleId` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `userId` INT UNSIGNED NOT NULL,
    `weekday` TINYINT UNSIGNED NOT NULL,
    `startTimeLocal` TIME NOT NULL,
    `endTimeLocal` TIME NOT NULL,
    `effectiveStartDate` DATE NULL,
    `effectiveEndDate` DATE NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT TRUE,
    `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updatedAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`availabilityRuleId`),
    KEY `idx_user_tutor_availability_rule_user_weekday` (`userId`, `weekday`),
    KEY `idx_user_tutor_availability_rule_user_active` (`userId`, `isActive`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
