CREATE TABLE IF NOT EXISTS `user` (
    userId                  INT             NOT NULL    AUTO_INCREMENT PRIMARY KEY,
    id                      VARCHAR(36)     NOT NULL,
    name                    VARCHAR(255)    NOT NULL,
    email                   VARCHAR(255)    NOT NULL    UNIQUE,
    emailVerified           BOOLEAN         NOT NULL,
    accountType             CHAR(1)         NOT NULL    DEFAULT(' '),
    agreedAccountChecks     BOOLEAN         NOT NULL    DEFAULT(0),
    image                   TEXT,
    createdAt               TIMESTAMP(3)    NOT NULL    DEFAULT CURRENT_TIMESTAMP(3),
    updatedAt               TIMESTAMP(3)    NOT NULL    DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
