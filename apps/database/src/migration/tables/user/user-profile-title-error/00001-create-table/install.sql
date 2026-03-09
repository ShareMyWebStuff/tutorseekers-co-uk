CREATE TABLE IF NOT EXISTS `user_profile_title_error` (
    `userId` INT UNSIGNED NOT NULL,
    `profileTitleError` VARCHAR(1000) NULL,
    `verifiedBy` INT UNSIGNED NULL,
    PRIMARY KEY (`userId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

