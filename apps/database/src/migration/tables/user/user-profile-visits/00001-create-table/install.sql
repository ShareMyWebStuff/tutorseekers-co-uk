CREATE TABLE IF NOT EXISTS `user_profile_visits` (
    `userId` INT UNSIGNED NOT NULL,
    `visitedUserId` INT UNSIGNED NOT NULL,
    `visitDate` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`userId`, `visitedUserId`),
    KEY `idx_user_profile_visits_visited_user` (`visitedUserId`, `visitDate`),
    KEY `idx_user_profile_visits_visit_date` (`visitDate`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
