CREATE TABLE IF NOT EXISTS `user_verifications` (
    `userId` INT UNSIGNED NOT NULL,
    `outstanding` BOOLEAN NOT NULL,
    `profilePhoto` BOOLEAN NOT NULL,
    `profileVideo` BOOLEAN NOT NULL,
    `photo_vs_photo_id` BOOLEAN NOT NULL,
    `photo` BOOLEAN NOT NULL,
    `photoId` BOOLEAN NOT NULL,
    `addressId` BOOLEAN NOT NULL,
    `dbs` BOOLEAN NOT NULL,
    `reference` BOOLEAN NOT NULL,
    `groupName` BOOLEAN NOT NULL,
    `addSubject` BOOLEAN NOT NULL,
    `profileTitle` BOOLEAN NOT NULL,
    `about` BOOLEAN NOT NULL,
    `qualCert` BOOLEAN NOT NULL DEFAULT false,
    PRIMARY KEY (`userId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
