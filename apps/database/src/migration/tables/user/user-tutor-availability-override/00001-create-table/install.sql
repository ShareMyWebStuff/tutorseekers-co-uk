CREATE TABLE IF NOT EXISTS `user_tutor_availability_override` (
    `availabilityOverrideId` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `userId` INT UNSIGNED NOT NULL,
    `startAtUtc` DATETIME NOT NULL,
    `endAtUtc` DATETIME NOT NULL,
    `note` VARCHAR(200) NULL,
    `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updatedAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`availabilityOverrideId`),
    KEY `idx_user_tutor_availability_override_user_start` (`userId`, `startAtUtc`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
