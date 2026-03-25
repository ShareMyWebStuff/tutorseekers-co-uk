CREATE TABLE IF NOT EXISTS `user_tutor_availability_slot` (
    `availabilitySlotId` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `userId` INT UNSIGNED NOT NULL,
    `slotStartUtc` DATETIME NOT NULL,
    `slotEndUtc` DATETIME NOT NULL,
    `slotDateLocal` DATE NOT NULL,
    `timeZone` VARCHAR(64) NOT NULL,
    `sourceKind` CHAR(1) NOT NULL,
    `sourceId` INT UNSIGNED NOT NULL,
    `slotStatus` CHAR(1) NOT NULL DEFAULT 'A',
    `generatedAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updatedAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`availabilitySlotId`),
    UNIQUE KEY `uq_user_tutor_availability_slot_user_start` (`userId`, `slotStartUtc`),
    KEY `idx_user_tutor_availability_slot_user_date_status` (`userId`, `slotDateLocal`, `slotStatus`),
    KEY `idx_user_tutor_availability_slot_source` (`sourceKind`, `sourceId`),
    KEY `idx_user_tutor_availability_slot_search` (`slotStatus`, `slotStartUtc`, `userId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
