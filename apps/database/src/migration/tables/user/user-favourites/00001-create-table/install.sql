CREATE TABLE IF NOT EXISTS `user_favourites` (
    `userId` INT UNSIGNED NOT NULL,
    `favouriteUserId` INT UNSIGNED NOT NULL,
    `createDate` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`userId`, `favouriteUserId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
