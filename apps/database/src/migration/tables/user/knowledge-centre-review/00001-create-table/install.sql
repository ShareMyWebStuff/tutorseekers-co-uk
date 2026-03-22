CREATE TABLE IF NOT EXISTS `knowledge_centre_blog_review` (
    `blogReviewId` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `blogId` INT UNSIGNED NOT NULL,
    `reviewerUserId` INT UNSIGNED NOT NULL,
    `rating` TINYINT UNSIGNED NOT NULL,
    `comment` VARCHAR(2000) NOT NULL,
    `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updatedAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`blogReviewId`),
    UNIQUE KEY `uq_knowledge_centre_blog_review_blog_user` (`blogId`, `reviewerUserId`),
    KEY `idx_knowledge_centre_blog_review_blog` (`blogId`, `createdAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `knowledge_centre_blog_review_reply` (
    `blogReviewReplyId` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `blogReviewId` INT UNSIGNED NOT NULL,
    `repliedByUserId` INT UNSIGNED NOT NULL,
    `comment` VARCHAR(2000) NOT NULL,
    `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updatedAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`blogReviewReplyId`),
    UNIQUE KEY `uq_knowledge_centre_blog_review_reply_review` (`blogReviewId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `knowledge_centre_course_review` (
    `courseReviewId` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `courseId` INT UNSIGNED NOT NULL,
    `reviewerUserId` INT UNSIGNED NOT NULL,
    `rating` TINYINT UNSIGNED NOT NULL,
    `comment` VARCHAR(2000) NOT NULL,
    `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updatedAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`courseReviewId`),
    UNIQUE KEY `uq_knowledge_centre_course_review_course_user` (`courseId`, `reviewerUserId`),
    KEY `idx_knowledge_centre_course_review_course` (`courseId`, `createdAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `knowledge_centre_course_review_reply` (
    `courseReviewReplyId` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `courseReviewId` INT UNSIGNED NOT NULL,
    `repliedByUserId` INT UNSIGNED NOT NULL,
    `comment` VARCHAR(2000) NOT NULL,
    `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updatedAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`courseReviewReplyId`),
    UNIQUE KEY `uq_knowledge_centre_course_review_reply_review` (`courseReviewId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
