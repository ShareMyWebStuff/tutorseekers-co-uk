CREATE TABLE IF NOT EXISTS `knowledge_centre_blog` (
    `blogId` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `createdByUserId` INT UNSIGNED NOT NULL,
    `courseId` INT UNSIGNED NULL,
    `courseSectionId` INT UNSIGNED NULL,
    `subjectId` SMALLINT UNSIGNED NOT NULL,
    `headerImageMediaId` INT UNSIGNED NULL,
    `title` VARCHAR(255) NOT NULL,
    `shortDescription` VARCHAR(1000) NOT NULL,
    `contentJson` LONGTEXT NOT NULL,
    `visibilityScope` CHAR(1) NOT NULL DEFAULT 'P',
    `publicationStatus` CHAR(1) NOT NULL DEFAULT 'D',
    `courseSortOrder` INT UNSIGNED NULL,
    `publishedAt` DATETIME NULL,
    `averageRating` DECIMAL(4,2) NOT NULL DEFAULT 0.00,
    `numberOfRatings` INT UNSIGNED NOT NULL DEFAULT 0,
    `numberOfViews` INT UNSIGNED NOT NULL DEFAULT 0,
    `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updatedAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`blogId`),
    KEY `idx_knowledge_centre_blog_subject_status` (`subjectId`, `publicationStatus`, `visibilityScope`, `createdAt`),
    KEY `idx_knowledge_centre_blog_creator_status` (`createdByUserId`, `publicationStatus`, `updatedAt`),
    KEY `idx_knowledge_centre_blog_course` (`courseId`, `courseSectionId`, `courseSortOrder`),
    KEY `idx_knowledge_centre_blog_image` (`headerImageMediaId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `knowledge_centre_blog_level` (
    `blogId` INT UNSIGNED NOT NULL,
    `subLevelId` INT UNSIGNED NOT NULL,
    PRIMARY KEY (`blogId`, `subLevelId`),
    KEY `idx_knowledge_centre_blog_level_lookup` (`subLevelId`, `blogId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `knowledge_centre_blog_tag` (
    `blogTagId` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `blogId` INT UNSIGNED NOT NULL,
    `tagValue` VARCHAR(100) NOT NULL,
    `tagNormalized` VARCHAR(100) NOT NULL,
    PRIMARY KEY (`blogTagId`),
    UNIQUE KEY `uq_knowledge_centre_blog_tag_blog_tag` (`blogId`, `tagNormalized`),
    KEY `idx_knowledge_centre_blog_tag_lookup` (`tagNormalized`, `blogId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `knowledge_centre_image_tag` (
    `imageTagId` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `mediaId` INT UNSIGNED NOT NULL,
    `userId` INT UNSIGNED NOT NULL,
    `tagValue` VARCHAR(100) NOT NULL,
    `tagNormalized` VARCHAR(100) NOT NULL,
    PRIMARY KEY (`imageTagId`),
    UNIQUE KEY `uq_knowledge_centre_image_tag_media_tag` (`mediaId`, `tagNormalized`),
    KEY `idx_knowledge_centre_image_tag_lookup` (`tagNormalized`, `mediaId`),
    KEY `idx_knowledge_centre_image_tag_user` (`userId`, `mediaId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `knowledge_centre_image_usage` (
    `imageUsageId` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `mediaId` INT UNSIGNED NOT NULL,
    `blogId` INT UNSIGNED NULL,
    `courseId` INT UNSIGNED NULL,
    `usageKind` CHAR(1) NOT NULL,
    `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`imageUsageId`),
    UNIQUE KEY `uq_knowledge_centre_image_usage_target` (`mediaId`, `blogId`, `courseId`, `usageKind`),
    KEY `idx_knowledge_centre_image_usage_media` (`mediaId`, `usageKind`),
    KEY `idx_knowledge_centre_image_usage_blog` (`blogId`, `usageKind`),
    KEY `idx_knowledge_centre_image_usage_course` (`courseId`, `usageKind`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
