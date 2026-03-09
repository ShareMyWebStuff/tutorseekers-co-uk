DROP TABLE IF EXISTS `user_exam`;

CREATE TABLE `user_exam` (
    `examId` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `userId` INT UNSIGNED NOT NULL,
    `certificateId` INT UNSIGNED NOT NULL,
    `subject` VARCHAR(80) NOT NULL,
    `grade` VARCHAR(20) NOT NULL,
    PRIMARY KEY (`examId`),
    KEY `idx_user_exam_user` (`userId`),
    KEY `idx_user_exam_certificate` (`certificateId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
