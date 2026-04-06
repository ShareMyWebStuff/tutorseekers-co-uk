CREATE TABLE IF NOT EXISTS `user_tutor_payment_order_lesson` (
    `paymentOrderLessonId` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `paymentOrderId` INT UNSIGNED NOT NULL,
    `lessonBookingId` INT UNSIGNED NOT NULL,
    `assignedByUserId` INT UNSIGNED NOT NULL,
    `assignedAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`paymentOrderLessonId`),
    UNIQUE KEY `uq_user_tutor_payment_order_lesson_lesson` (`lessonBookingId`),
    KEY `idx_user_tutor_payment_order_lesson_order` (`paymentOrderId`, `assignedAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
