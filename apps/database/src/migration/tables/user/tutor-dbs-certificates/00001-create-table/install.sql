CREATE TABLE IF NOT EXISTS `tutor_dbs_certificates` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `tutor_id` INT UNSIGNED NOT NULL,
    `dbs_number` VARCHAR(12) NOT NULL,
    `issue_date` DATE NOT NULL,
    `expiry_date` DATE NULL,
    `status` ENUM('pending_review', 'approved', 'rejected', 'expired') NOT NULL DEFAULT 'pending_review',
    `reviewed_at` DATETIME NULL,
    `reviewed_by` INT UNSIGNED NULL,
    `rejection_reason` TEXT NULL,
    `legacy_group_key` VARCHAR(128) NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_tutor_dbs_certificates_tutor` (`tutor_id`),
    KEY `idx_tutor_dbs_certificates_latest` (`tutor_id`, `issue_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
