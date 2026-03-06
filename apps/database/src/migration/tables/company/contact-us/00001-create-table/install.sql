CREATE TABLE IF NOT EXISTS contact_us (
    contactId   INT             NOT NULL AUTO_INCREMENT PRIMARY KEY,
    userId      INT             NULL,
    name        VARCHAR(100)    NOT NULL,
    email       VARCHAR(255)    NOT NULL,
    message     TEXT            NOT NULL,
    createdAt   TIMESTAMP(3)    NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updatedAt   TIMESTAMP(3)    NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    INDEX idx_contact_us_createdAt (createdAt),
    INDEX idx_contact_us_userId (userId)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
