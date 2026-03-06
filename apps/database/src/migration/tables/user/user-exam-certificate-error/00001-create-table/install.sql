CREATE TABLE IF NOT EXISTS `user_exam_certificate_error` (
    `certificateId` INTEGER UNSIGNED NOT NULL,
    `userId` INTEGER UNSIGNED NOT NULL,
    `comment` VARCHAR(1000) NOT NULL,
    `verifiedBy` INT UNSIGNED NULL,
    PRIMARY KEY (`certificateId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
