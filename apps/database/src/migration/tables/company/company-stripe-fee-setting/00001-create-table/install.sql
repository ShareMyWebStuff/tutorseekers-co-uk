CREATE TABLE IF NOT EXISTS `company_stripe_fee_setting` (
    `feeSettingId` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `feeScope` CHAR(1) NOT NULL,
    `fixedFeeAmount` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    `minimumPaymentAmount` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    `updatedByUserId` INT UNSIGNED NULL,
    `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updatedAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`feeSettingId`),
    UNIQUE KEY `uq_company_stripe_fee_setting_scope` (`feeScope`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
