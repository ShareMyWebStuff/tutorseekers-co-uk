ALTER TABLE user_tutor_availability_slot
    ADD KEY idx_user_tutor_availability_slot_search (slotStatus, slotStartUtc, userId);
