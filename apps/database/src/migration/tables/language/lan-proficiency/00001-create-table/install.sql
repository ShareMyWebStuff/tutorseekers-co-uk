CREATE TABLE IF NOT EXISTS `lan_proficiency`
(
    `proficiencyId` SMALLINT UNSIGNED NOT NULL,
    `proficiency` VARCHAR(15) NOT NULL,
    PRIMARY KEY (`proficiencyId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
