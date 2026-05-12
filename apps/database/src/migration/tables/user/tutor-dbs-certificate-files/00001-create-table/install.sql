CREATE TABLE IF NOT EXISTS `tutor_dbs_certificate_files` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `dbs_certificate_id` INT UNSIGNED NOT NULL,
    `storage_key` VARCHAR(512) NOT NULL,
    `original_filename` VARCHAR(255) NOT NULL,
    `mime_type` VARCHAR(128) NOT NULL,
    `file_size` BIGINT UNSIGNED NOT NULL,
    `file_suffix` VARCHAR(8) NOT NULL,
    `legacy_media_id` INT UNSIGNED NULL,
    `page_number` SMALLINT UNSIGNED NULL,
    `uploaded_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_tutor_dbs_certificate_files_certificate` (`dbs_certificate_id`),
    CONSTRAINT `fk_tutor_dbs_certificate_files_certificate`
        FOREIGN KEY (`dbs_certificate_id`) REFERENCES `tutor_dbs_certificates` (`id`)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
