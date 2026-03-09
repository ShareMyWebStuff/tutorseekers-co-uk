CREATE TABLE IF NOT EXISTS `user_profile_title_new` (
    `userId` INT UNSIGNED NOT NULL,
    `profileTitleNew` VARCHAR(200) NULL,
    PRIMARY KEY (`userId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

