CREATE TABLE IF NOT EXISTS `group_member` (
    `groupId` INT UNSIGNED NOT NULL,
    `userId` INT UNSIGNED NOT NULL,
    `active` BOOLEAN NOT NULL DEFAULT TRUE,
    `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`groupId`, `userId`),
    KEY `idx_group_member_user_id` (`userId`),
    CONSTRAINT `fk_group_member_group`
        FOREIGN KEY (`groupId`) REFERENCES `user_groups` (`groupId`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
