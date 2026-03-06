CREATE TABLE IF NOT EXISTS `user_subject` (
    userId      INTEGER UNSIGNED    NOT NULL,
    subjectId   SMALLINT UNSIGNED   NOT NULL,
    sublevelId  INTEGER UNSIGNED    NOT NULL,
    inPerson    DECIMAL(5, 2)       NULL,
    online      DECIMAL(5, 2)       NULL,
    PRIMARY KEY (`userId`, `subjectId`, `sublevelId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
