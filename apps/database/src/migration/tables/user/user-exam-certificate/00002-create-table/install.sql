DROP TABLE IF EXISTS `user_exam_certificate`;

CREATE TABLE `user_exam_certificate` (
    `certificateId` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `userId` INT UNSIGNED NOT NULL,
    `mediaId` INT UNSIGNED NOT NULL,
    `institute` VARCHAR(100) NOT NULL,
    `level` VARCHAR(25) NOT NULL,
    `certificateYear` SMALLINT UNSIGNED NOT NULL,
    `valid` BOOLEAN NOT NULL,
    `verifiedBy` INT UNSIGNED NULL,
    `createDate` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`certificateId`, `valid`),
    KEY `idx_user_exam_certificate_user` (`userId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
