/*

PROCEDURE : spUserMediaDelete

DESCRIPTION   : This procedure deletes the user_media record and removes any flags set for admin to verify.

*/
CREATE PROCEDURE spUserMediaDelete
(
	IN	p_user_id				INT UNSIGNED,
	IN	p_media_id				INT UNSIGNED,
    IN	p_media_cat_id          SMALLINT UNSIGNED
)
BEGIN

	DECLARE v_media_id		INTEGER UNSIGNED;
    DECLARE v_affected_rows	INTEGER UNSIGNED;
    DECLARE v_changed_rows	INTEGER UNSIGNED;
	DECLARE v_msg			VARCHAR(80);

	SET v_affected_rows = 0;

    DELETE FROM user_media 
	WHERE userId = p_user_id
	AND mediaId = p_media_id;
	SET v_affected_rows = ROW_COUNT();

    DELETE 
	FROM 	user_media_unverified 
	WHERE 	userId = p_user_id 
	AND 	mediaId = p_media_id;

	SELECT	COUNT(*)
	INTO	@cnt
	FROM	user_media
	WHERE	userId = p_user_id
	AND		mediaCatId = p_media_cat_id
	AND     status = 'U';

	UPDATE	userVerifications
	SET		profile_photo = CASE WHEN p_media_cat_id = 1 THEN @cnt > 0 ELSE profile_photo END,
			profile_video = CASE WHEN p_media_cat_id = 2 THEN @cnt > 0 ELSE profile_video END,
			photo_id      = CASE WHEN p_media_cat_id = 3 THEN @cnt > 0 ELSE photo_id END,
			address_id    = CASE WHEN p_media_cat_id = 4 THEN @cnt > 0 ELSE address_id END,
			dbs           = CASE WHEN p_media_cat_id = 5 THEN @cnt > 0 ELSE dbs END,
			photo         = CASE WHEN p_media_cat_id = 6 THEN @cnt > 0 ELSE photo END,
			reference     = CASE WHEN p_media_cat_id = 7 THEN @cnt > 0 ELSE reference END,
			outstanding = CASE WHEN profile_photo OR profile_video OR photo_vs_photo_id OR photo OR photo_id OR address_id OR dbs OR reference OR group_name OR add_subject OR profileTitle OR about OR qual_cert THEN true ELSE false END
	WHERE	userId = p_user_id;

 	SELECT v_media_id as mediaId, v_affected_rows as affectedRows, v_changed_rows as changedRows, v_msg as msg;

END


