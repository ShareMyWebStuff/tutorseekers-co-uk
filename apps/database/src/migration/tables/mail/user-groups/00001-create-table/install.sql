CREATE TABLE IF NOT EXISTS `user_groups` (
    `groupId` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `groupOwnerUserId` INT UNSIGNED NOT NULL,
    `groupName` VARCHAR(50) NOT NULL,
    `numberOfMembers` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    `mailbox` BOOLEAN NOT NULL DEFAULT FALSE,
    `active` BOOLEAN NOT NULL DEFAULT TRUE,
    `verified` BOOLEAN NOT NULL DEFAULT TRUE,
    `verifiedByUserId` INT UNSIGNED NULL,
    `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`groupId`),
    KEY `idx_user_groups_owner` (`groupOwnerUserId`),
    KEY `idx_user_groups_verified_by` (`verifiedByUserId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `user_groups` (
    `groupId`,
    `groupOwnerUserId`,
    `groupName`,
    `numberOfMembers`,
    `mailbox`,
    `active`,
    `verified`,
    `verifiedByUserId`
)
SELECT 1, 1, 'Admin', 0, TRUE, TRUE, TRUE, 1
FROM `user`
WHERE `userId` = 1
  AND NOT EXISTS (
      SELECT 1
      FROM `user_groups`
      WHERE `groupId` = 1
  );

INSERT INTO `messages_unseen` (
    `user_grp_id`,
    `user_acc`,
    `no_messages`,
    `no_profile_visits`,
    `no_favourites`,
    `reload_profile`
)
SELECT 1, FALSE, 0, 0, 0, FALSE
FROM DUAL
WHERE EXISTS (
    SELECT 1
    FROM `user_groups`
    WHERE `groupId` = 1
)
AND NOT EXISTS (
    SELECT 1
    FROM `messages_unseen`
    WHERE `user_grp_id` = 1
      AND `user_acc` = FALSE
);
