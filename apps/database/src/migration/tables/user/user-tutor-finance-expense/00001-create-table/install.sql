CREATE TABLE IF NOT EXISTS `user_tutor_finance_expense` (
    `financeExpenseId` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `tutorUserId` INT UNSIGNED NOT NULL,
    `expenseCategory` CHAR(1) NOT NULL,
    `title` VARCHAR(120) NOT NULL,
    `description` VARCHAR(1000) NULL,
    `amount` DECIMAL(10,2) NOT NULL,
    `expenseDate` DATE NOT NULL,
    `stockQuantity` SMALLINT UNSIGNED NULL,
    `remainingStockQuantity` SMALLINT UNSIGNED NULL,
    `receiptBucket` VARCHAR(255) NULL,
    `receiptKey` VARCHAR(500) NULL,
    `receiptFileName` VARCHAR(255) NULL,
    `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updatedAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`financeExpenseId`),
    KEY `idx_user_tutor_finance_expense_tutor` (`tutorUserId`, `expenseDate`, `financeExpenseId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
