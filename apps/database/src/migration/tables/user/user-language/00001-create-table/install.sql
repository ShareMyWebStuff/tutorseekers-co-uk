CREATE TABLE IF NOT EXISTS `user_language` (
    `userId` INTEGER UNSIGNED NOT NULL,
    `languageId` SMALLINT UNSIGNED NOT NULL,
    `spokenProficiencyId` TINYINT UNSIGNED NOT NULL,
    `writtenProficiencyId` TINYINT UNSIGNED NOT NULL,
    `native` BOOLEAN NOT NULL,
    PRIMARY KEY (`userId`, `languageId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
