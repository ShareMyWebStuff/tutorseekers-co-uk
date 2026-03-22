CREATE TABLE IF NOT EXISTS `knowledge_centre_image_variant` (
    `imageVariantId` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `mediaId` INT UNSIGNED NOT NULL,
    `variantType` VARCHAR(16) NOT NULL,
    `fileSuffix` VARCHAR(5) NOT NULL,
    `width` SMALLINT UNSIGNED NOT NULL,
    `height` SMALLINT UNSIGNED NOT NULL,
    `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updatedAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`imageVariantId`),
    UNIQUE KEY `uq_knowledge_centre_image_variant_media_type` (`mediaId`, `variantType`),
    KEY `idx_knowledge_centre_image_variant_media` (`mediaId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
