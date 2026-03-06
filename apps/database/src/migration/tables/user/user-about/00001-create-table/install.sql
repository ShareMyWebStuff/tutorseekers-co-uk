CREATE TABLE IF NOT EXISTS `user_about` (
    `userId` INT UNSIGNED NOT NULL,
    `aboutYou` VARCHAR(5000) NOT NULL,
    `experience` VARCHAR(5000) NOT NULL,
    `methods` VARCHAR(5000) NOT NULL,
    `verifiedBy` INT UNSIGNED NULL,
    PRIMARY KEY (`userId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
