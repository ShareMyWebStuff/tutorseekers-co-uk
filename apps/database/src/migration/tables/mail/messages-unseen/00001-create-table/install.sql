--
-- Creates the messages_unseen table that tracks unseen counters for users or mailboxes
--
-- user_grp_id         id of user or unique mailbox id
-- user_acc            TRUE  - user_grp_id is a user id
--                     FALSE - user_grp_id is a mailbox id
-- no_messages         number of unseen messages
-- no_profile_visits   number of unseen profile visits
-- no_favourites       number of unseen favourites
-- reload_profile      requests the browser to reload profile content (e.g. error updates)
CREATE TABLE IF NOT EXISTS messages_unseen (
    user_grp_id         INT UNSIGNED        NOT NULL,
    user_acc            BOOLEAN             NOT NULL,
    no_messages         SMALLINT UNSIGNED   NOT NULL,
    no_profile_visits   SMALLINT UNSIGNED   NOT NULL,
    no_favourites       SMALLINT UNSIGNED   NOT NULL,
    reload_profile      BOOLEAN             NOT NULL    DEFAULT FALSE,
    PRIMARY KEY (user_grp_id, user_acc)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
