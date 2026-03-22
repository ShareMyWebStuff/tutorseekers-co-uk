CREATE TABLE IF NOT EXISTS `knowledge_centre_course` (
    `courseId` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `createdByUserId` INT UNSIGNED NOT NULL,
    `subjectId` SMALLINT UNSIGNED NOT NULL,
    `headerImageMediaId` INT UNSIGNED NULL,
    `title` VARCHAR(255) NOT NULL,
    `shortDescription` VARCHAR(1000) NOT NULL,
    `visibilityScope` CHAR(1) NOT NULL DEFAULT 'P',
    `publicationStatus` CHAR(1) NOT NULL DEFAULT 'D',
    `rejectionReason` VARCHAR(1000) NULL,
    `submittedAt` DATETIME NULL,
    `verifiedByUserId` INT UNSIGNED NULL,
    `verifiedAt` DATETIME NULL,
    `averageRating` DECIMAL(4,2) NOT NULL DEFAULT 0.00,
    `numberOfRatings` INT UNSIGNED NOT NULL DEFAULT 0,
    `numberOfViews` INT UNSIGNED NOT NULL DEFAULT 0,
    `numberOfBlogsContained` INT UNSIGNED NOT NULL DEFAULT 0,
    `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updatedAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`courseId`),
    KEY `idx_knowledge_centre_course_subject_status` (`subjectId`, `publicationStatus`, `visibilityScope`, `createdAt`),
    KEY `idx_knowledge_centre_course_creator_status` (`createdByUserId`, `publicationStatus`, `updatedAt`),
    KEY `idx_knowledge_centre_course_image` (`headerImageMediaId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `knowledge_centre_course_level` (
    `courseId` INT UNSIGNED NOT NULL,
    `subLevelId` INT UNSIGNED NOT NULL,
    PRIMARY KEY (`courseId`, `subLevelId`),
    KEY `idx_knowledge_centre_course_level_level` (`subLevelId`, `courseId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `knowledge_centre_course_tag` (
    `courseTagId` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `courseId` INT UNSIGNED NOT NULL,
    `tagValue` VARCHAR(100) NOT NULL,
    `tagNormalized` VARCHAR(100) NOT NULL,
    PRIMARY KEY (`courseTagId`),
    UNIQUE KEY `uq_knowledge_centre_course_tag_course_tag` (`courseId`, `tagNormalized`),
    KEY `idx_knowledge_centre_course_tag_lookup` (`tagNormalized`, `courseId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `knowledge_centre_course_section` (
    `courseSectionId` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `courseId` INT UNSIGNED NOT NULL,
    `sectionTitle` VARCHAR(255) NOT NULL,
    `sortOrder` INT UNSIGNED NOT NULL DEFAULT 1,
    `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updatedAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`courseSectionId`),
    KEY `idx_knowledge_centre_course_section_course` (`courseId`, `sortOrder`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
