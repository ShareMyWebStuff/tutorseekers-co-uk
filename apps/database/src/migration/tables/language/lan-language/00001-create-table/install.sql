CREATE TABLE IF NOT EXISTS `lan_language`
(
    `languageId` SMALLINT UNSIGNED NOT NULL,
    `language` VARCHAR(25) NOT NULL,
    PRIMARY KEY (`languageId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
