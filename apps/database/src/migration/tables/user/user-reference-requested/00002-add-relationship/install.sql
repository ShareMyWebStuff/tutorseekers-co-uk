ALTER TABLE `user_reference_requested`
    ADD COLUMN `relationship` VARCHAR(40) NOT NULL DEFAULT 'Other'
    AFTER `email`;
