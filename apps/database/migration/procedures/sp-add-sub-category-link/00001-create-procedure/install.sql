CREATE PROCEDURE `spAddSubCategoryLink`
(
    p_subject		VARCHAR(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci,
	p_category		VARCHAR(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci,
	p_area			VARCHAR(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci,
	p_subArea		VARCHAR(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci,
    p_levelLabel	VARCHAR(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci
)
BEGIN

    DECLARE v_affected_rows	INTEGER UNSIGNED;
    DECLARE v_changed_rows	INTEGER UNSIGNED;
    DECLARE v_success       BOOLEAN;
    DECLARE v_msg			VARCHAR(128);
    DECLARE v_cnt           INTEGER  UNSIGNED;
    DECLARE v_subjectId     INT UNSIGNED;
    DECLARE v_levelId       INT UNSIGNED;
    DECLARE v_categoryId    INT UNSIGNED;
    DECLARE v_rc            INT;

	SET v_success = true,
		v_msg = '';

    IF (p_subject IS NULL OR p_subject = '') THEN
        SET v_msg = CONCAT(
            'Please enter a subject. subject=',
            LEFT(COALESCE(p_subject, '<NULL>'), 40)
        );
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = v_msg;
	END IF;

    IF (p_category IS NULL OR p_category = '') THEN
        SET v_msg = CONCAT(
            'Please enter a subject category. category=',
            LEFT(COALESCE(p_category, '<NULL>'), 40)
        );
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = v_msg;
	END IF;

    IF (p_area IS NULL OR p_area = '') THEN
        SET v_msg = CONCAT(
            'Please enter an area. area=',
            LEFT(COALESCE(p_area, '<NULL>'), 40)
        );
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = v_msg;
	END IF;

	-- Get the subjectId
	IF (v_success = true ) THEN
		SELECT	subjectId
		INTO    v_subjectId
		FROM	sub_subject
		WHERE	subject COLLATE utf8mb4_0900_ai_ci = p_subject COLLATE utf8mb4_0900_ai_ci;
		SET v_rc = row_count();

		IF (v_rc != 1) THEN
            SET v_msg = CONCAT(
                'Subject does not exist. subject=',
                LEFT(COALESCE(p_subject, '<NULL>'), 40)
            );
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = v_msg;
		END IF;

	END IF;

	-- Get the levelId
	IF (v_success = true ) THEN
		SELECT	levelId
		INTO    v_levelId
		FROM	sub_level_title
		WHERE	levelLabel COLLATE utf8mb4_0900_ai_ci = p_levelLabel COLLATE utf8mb4_0900_ai_ci;
		SET v_rc = row_count();

		IF (v_rc != 1) THEN
            SET v_msg = CONCAT(
                'Subject level does not exist. levelLabel=',
                LEFT(COALESCE(p_levelLabel, '<NULL>'), 30),
                ', subject=',
                LEFT(COALESCE(p_subject, '<NULL>'), 20)
            );
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = v_msg;
		END IF;

	END IF;

	-- Get the sub_category
	IF (v_success = true ) THEN
		SELECT	categoryId
		INTO    v_categoryId
		FROM	sub_category
		WHERE	category COLLATE utf8mb4_0900_ai_ci = p_category COLLATE utf8mb4_0900_ai_ci
        AND     area COLLATE utf8mb4_0900_ai_ci = p_area COLLATE utf8mb4_0900_ai_ci
        AND     subArea COLLATE utf8mb4_0900_ai_ci <=> p_subArea COLLATE utf8mb4_0900_ai_ci;
		SET v_rc = row_count();

		IF (v_rc != 1) THEN
            SET v_msg = CONCAT(
                'Subject category missing. category=',
                LEFT(COALESCE(p_category, '<NULL>'), 24),
                ', area=',
                LEFT(COALESCE(p_area, '<NULL>'), 20),
                ', subArea=',
                LEFT(COALESCE(p_subArea, '<NULL>'), 16)
            );
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = v_msg;
		END IF;

	END IF;

    -- Add the subject category link
   	IF (v_success = true ) THEN
		SELECT	COUNT(*)
		INTO    v_rc
		FROM	sub_subject_link
		WHERE	subjectId = v_subjectId
        AND     categoryId = v_categoryId
        AND     levelId = v_levelId;

		IF (v_rc != 1) THEN
            INSERT INTO sub_subject_link ( subjectId, categoryId, levelId ) VALUES ( v_subjectId, v_categoryId, v_levelId );
		END IF;

	END IF;


END
