CREATE TABLE IF NOT EXISTS `user_tutor_payment_product` (
    `paymentProductId` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `tutorUserId` INT UNSIGNED NOT NULL,
    `productType` CHAR(1) NOT NULL,
    `title` VARCHAR(120) NOT NULL,
    `description` VARCHAR(1000) NULL,
    `subjectLabel` VARCHAR(80) NULL,
    `levelLabel` VARCHAR(80) NULL,
    `deliveryMode` CHAR(1) NULL,
    `priceAmount` DECIMAL(10,2) NOT NULL,
    `lessonCreditCount` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    `discountPercent` DECIMAL(5,2) NULL,
    `isActive` TINYINT(1) NOT NULL DEFAULT 1,
    `sortOrder` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updatedAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`paymentProductId`),
    KEY `idx_user_tutor_payment_product_tutor` (`tutorUserId`, `isActive`, `sortOrder`, `paymentProductId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
