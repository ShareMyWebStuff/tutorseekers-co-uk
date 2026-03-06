CREATE TABLE IF NOT EXISTS `user_about_new` (
    `userId` INT UNSIGNED NOT NULL,
    `aboutYouNew` VARCHAR(5000) NOT NULL,
    `experienceNew` VARCHAR(5000) NOT NULL,
    `methodsNew` VARCHAR(5000) NOT NULL,
    PRIMARY KEY (`userId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
