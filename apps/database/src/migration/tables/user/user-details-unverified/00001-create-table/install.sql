CREATE TABLE IF NOT EXISTS `user_details_unverified` (
    `userId` INT UNSIGNED NOT NULL,
    `profileTitle` VARCHAR(1000) NOT NULL,
    PRIMARY KEY (`userId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
