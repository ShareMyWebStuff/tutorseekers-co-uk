CREATE TABLE IF NOT EXISTS `user_reference_requested` (
    `referenceId` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `userId` INTEGER UNSIGNED NOT NULL,
    `title` VARCHAR(10) NOT NULL,
    `firstname` VARCHAR(50) NOT NULL,
    `lastname` VARCHAR(50) NOT NULL,
    `email` VARCHAR(254) NOT NULL,
    `status` CHAR(1) NOT NULL DEFAULT 'N',
    `lastSent` TIMESTAMP NULL,
    `sentCount` SMALLINT NOT NULL DEFAULT 0,
    `verifiedBy` INTEGER UNSIGNED NULL,
    PRIMARY KEY (`referenceId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
