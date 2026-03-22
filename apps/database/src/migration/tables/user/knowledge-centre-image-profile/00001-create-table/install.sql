CREATE TABLE IF NOT EXISTS `knowledge_centre_image_profile` (
    `mediaId` INT UNSIGNED NOT NULL,
    `allowHeader` TINYINT(1) NOT NULL DEFAULT 1,
    `allowContent` TINYINT(1) NOT NULL DEFAULT 1,
    `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updatedAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`mediaId`),
    KEY `idx_knowledge_centre_image_profile_header` (`allowHeader`, `mediaId`),
    KEY `idx_knowledge_centre_image_profile_content` (`allowContent`, `mediaId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `knowledge_centre_image_profile` (`mediaId`, `allowHeader`, `allowContent`)
SELECT `mediaId`, 1, 1
FROM `user_media_profile`
WHERE `mediaCatId` = 12
  AND `mediaTypeId` = 130
ON DUPLICATE KEY UPDATE
    `mediaId` = VALUES(`mediaId`);
