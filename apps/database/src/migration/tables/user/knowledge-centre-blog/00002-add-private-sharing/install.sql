CREATE TABLE IF NOT EXISTS `knowledge_centre_blog_share` (
    `blogShareId` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `blogId` INT UNSIGNED NOT NULL,
    `sharedUserId` INT UNSIGNED NOT NULL,
    `sharedByUserId` INT UNSIGNED NOT NULL,
    `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updatedAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`blogShareId`),
    UNIQUE KEY `uq_knowledge_centre_blog_share_blog_user` (`blogId`, `sharedUserId`),
    KEY `idx_knowledge_centre_blog_share_user_blog` (`sharedUserId`, `blogId`),
    KEY `idx_knowledge_centre_blog_share_owner_blog` (`sharedByUserId`, `blogId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
