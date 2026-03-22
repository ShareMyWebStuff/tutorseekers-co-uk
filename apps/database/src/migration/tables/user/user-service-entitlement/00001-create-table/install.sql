CREATE TABLE IF NOT EXISTS `user_service_entitlement` (
    `serviceEntitlementId` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `userId` INT UNSIGNED NOT NULL,
    `serviceCode` VARCHAR(64) NOT NULL,
    `entitlementStatus` CHAR(1) NOT NULL DEFAULT 'A',
    `startsAt` DATETIME NULL,
    `endsAt` DATETIME NULL,
    `grantedByUserId` INT UNSIGNED NULL,
    `note` VARCHAR(500) NULL,
    `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updatedAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`serviceEntitlementId`),
    UNIQUE KEY `uq_user_service_entitlement_user_code` (`userId`, `serviceCode`),
    KEY `idx_user_service_entitlement_service_status` (`serviceCode`, `entitlementStatus`, `startsAt`, `endsAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
