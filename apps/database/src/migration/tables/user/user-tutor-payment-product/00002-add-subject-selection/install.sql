ALTER TABLE `user_tutor_payment_product`
    ADD COLUMN `subjectId` INT UNSIGNED NULL AFTER `description`,
    ADD COLUMN `levelIdsCsv` VARCHAR(255) NULL AFTER `levelLabel`;
