DROP TABLE IF EXISTS `user_media_profile`;

CREATE TABLE `user_media_profile` (
    `mediaId` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `userId` INT UNSIGNED NOT NULL,
    `mediaCatId` SMALLINT UNSIGNED NOT NULL,
    `mediaTypeId` SMALLINT UNSIGNED NOT NULL,
    `slotNo` SMALLINT UNSIGNED NOT NULL,
    `fileSuffix` VARCHAR(5) NOT NULL,
    `status` CHAR(1) NOT NULL DEFAULT 'U',
    `verifiedBy` INT UNSIGNED NULL,
    PRIMARY KEY (`mediaId`),
    KEY `idx_user_media_profile_user_cat` (`userId`, `mediaCatId`),
    KEY `idx_user_media_profile_user_type` (`userId`, `mediaTypeId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
