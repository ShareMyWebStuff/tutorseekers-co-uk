CREATE TABLE IF NOT EXISTS `user_about_error` (
    `userId` INT UNSIGNED NOT NULL,
    `aboutYouError` VARCHAR(1000) NULL,
    `experienceError` VARCHAR(1000) NULL,
    `methodsError` VARCHAR(1000) NULL,
    `verifiedBy` INT UNSIGNED NULL,
    PRIMARY KEY (`userId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
