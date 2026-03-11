CREATE TABLE IF NOT EXISTS `user_tutor_availability_block` (
    `availabilityBlockId` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `userId` INT UNSIGNED NOT NULL,
    `startAtUtc` DATETIME NOT NULL,
    `endAtUtc` DATETIME NOT NULL,
    `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updatedAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`availabilityBlockId`),
    KEY `idx_user_tutor_availability_block_user_start` (`userId`, `startAtUtc`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
