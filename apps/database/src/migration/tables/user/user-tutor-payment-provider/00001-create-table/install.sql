CREATE TABLE IF NOT EXISTS `user_tutor_payment_provider` (
    `paymentProviderId` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `tutorUserId` INT UNSIGNED NOT NULL,
    `providerCode` VARCHAR(20) NOT NULL DEFAULT 'stripe',
    `appEnvironment` VARCHAR(10) NOT NULL,
    `stripeAccountId` VARCHAR(255) NULL,
    `detailsSubmitted` TINYINT(1) NOT NULL DEFAULT 0,
    `chargesEnabled` TINYINT(1) NOT NULL DEFAULT 0,
    `payoutsEnabled` TINYINT(1) NOT NULL DEFAULT 0,
    `isSandbox` TINYINT(1) NOT NULL DEFAULT 1,
    `onboardingCompletedAt` DATETIME NULL,
    `lastStripeSyncAt` DATETIME NULL,
    `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updatedAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`paymentProviderId`),
    UNIQUE KEY `uq_user_tutor_payment_provider_user_env` (`tutorUserId`, `providerCode`, `appEnvironment`),
    KEY `idx_user_tutor_payment_provider_env` (`appEnvironment`, `providerCode`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
