ALTER TABLE `user_tutor_payment_order`
    ADD COLUMN `miscellaneousReceivedAt` DATETIME NULL AFTER `paidAt`,
    ADD COLUMN `miscellaneousReceivedByUserId` INT UNSIGNED NULL AFTER `miscellaneousReceivedAt`;
