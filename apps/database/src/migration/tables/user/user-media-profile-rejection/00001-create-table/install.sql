DROP TABLE IF EXISTS `user_media_profile_rejection`;

CREATE TABLE `user_media_profile_rejection` (
    `mediaId` INT UNSIGNED NOT NULL,
    `userId` INT UNSIGNED NOT NULL,
    `comment` VARCHAR(1000) NOT NULL,
    `rejectedBy` INT UNSIGNED NULL,
    PRIMARY KEY (`mediaId`),
    KEY `idx_user_media_profile_rejection_user` (`userId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
