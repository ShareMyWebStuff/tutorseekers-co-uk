CREATE TABLE IF NOT EXISTS `user_subject` (
    `userId` INT UNSIGNED NOT NULL,
    `subjectId` INT UNSIGNED NOT NULL,
    `subLevelId` INT UNSIGNED NOT NULL,
    `inPerson` DECIMAL(5, 2) NULL,
    `online` DECIMAL(5, 2) NULL,
    PRIMARY KEY (`userId`, `subjectId`, `subLevelId`),
    KEY `idx_user_subject_search` (`subjectId`, `subLevelId`, `userId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
