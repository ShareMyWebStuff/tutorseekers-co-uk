CREATE PROCEDURE `spAddSubCategoryLink`
(
    p_subject		VARCHAR(50),
	p_category		VARCHAR(50),
	p_area			VARCHAR(50),
	p_subArea		VARCHAR(50),
    p_levelLabel	VARCHAR(50)
)
BEGIN

    DECLARE v_affected_rows	INTEGER UNSIGNED;
    DECLARE v_changed_rows	INTEGER UNSIGNED;
    DECLARE v_success       BOOLEAN;
    DECLARE v_msg			VARCHAR(80);
    DECLARE v_cnt           INTEGER  UNSIGNED;
    DECLARE v_subjectId     INT UNSIGNED;
    DECLARE v_levelId       INT UNSIGNED;
    DECLARE v_categoryId    INT UNSIGNED;
    DECLARE v_rc            INT;

	SET v_success = true,
		v_msg = '';

    IF (p_subject IS NULL OR p_subject = '') THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Please enter a subject.';
	END IF;

    IF (p_category IS NULL OR p_category = '') THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Please enter a subject category.';
	END IF;

    IF (p_area IS NULL OR p_area = '') THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Please enter a area.';
	END IF;

	-- Get the subjectId
	IF (v_success = true ) THEN
		SELECT	subjectId
		INTO    v_subjectId
		FROM	sub_subject
		WHERE	subject = p_subject;
		SET v_rc = row_count();

		IF (v_rc != 1) THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Subject does not exist.';
		END IF;

	END IF;

	-- Get the levelId
	IF (v_success = true ) THEN
		SELECT	levelId
		INTO    v_levelId
		FROM	sub_level_title
		WHERE	levelLabel = p_levelLabel;
		SET v_rc = row_count();

		IF (v_rc != 1) THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Subject level does not exist.';
		END IF;

	END IF;

	-- Get the sub_category
	IF (v_success = true ) THEN
		SELECT	categoryId
		INTO    v_categoryId
		FROM	sub_category
		WHERE	category = p_category
        AND     area = p_area
        AND     ( subArea IS NULL OR subArea = p_subArea );
		SET v_rc = row_count();

		IF (v_rc != 1) THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Subject category does not exist.';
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