CREATE TABLE IF NOT EXISTS `user_exam_certificate` (
    `certificateId` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `userId` INTEGER UNSIGNED NOT NULL,
    `mediaId` INTEGER UNSIGNED NOT NULL,
    `institute` VARCHAR(100) NOT NULL,
    `level` VARCHAR(25) NOT NULL,
    `certificateYear` SMALLINT UNSIGNED NOT NULL,
    `valid` BOOLEAN NOT NULL,
    `verifiedBy` INT UNSIGNED NULL,
    `createDate` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`certificateId`, `valid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
