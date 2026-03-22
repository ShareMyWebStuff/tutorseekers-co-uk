CREATE TABLE IF NOT EXISTS `message_block` (
    `userGrpId` INT UNSIGNED NOT NULL,
    `userAcc` BOOLEAN NOT NULL,
    `blockedUserGrpId` INT UNSIGNED NOT NULL,
    `blockedUserAcc` BOOLEAN NOT NULL,
    PRIMARY KEY (`userGrpId`, `userAcc`, `blockedUserGrpId`, `blockedUserAcc`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
