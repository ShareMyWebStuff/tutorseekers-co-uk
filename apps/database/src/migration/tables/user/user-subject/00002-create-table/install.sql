ALTER TABLE user_subject
    ADD KEY idx_user_subject_search (subjectId, subLevelId, userId);
