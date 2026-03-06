CREATE PROCEDURE `spSearchTutors`
				(
					IN	p_user_id		INT UNSIGNED,
					IN	p_subject_id	SMALLINT UNSIGNED,
					IN	p_level_id		SMALLINT UNSIGNED,
					IN	p_location		VARCHAR(200),
					IN	p_country_id	SMALLINT UNSIGNED,
					IN  p_distance		SMALLINT UNSIGNED,
					IN  p_start_limit   INT UNSIGNED,
					IN  p_offset_limit  INT UNSIGNED
				)
BEGIN

	DROP TEMPORARY TABLE IF EXISTS tmpLocation;

	CREATE TEMPORARY TABLE tmpLocation 
	(
		source					CHAR(1),
		countryId              SMALLINT UNSIGNED   NOT NULL,
	    location_id             INTEGER UNSIGNED    NOT NULL,
		distance                DECIMAL(4,2)        NULL
	);
	CREATE UNIQUE INDEX tmp_location_location_id ON tmpLocation ( location_id );

	DROP TEMPORARY TABLE IF EXISTS tmpSubjects;

	CREATE TEMPORARY TABLE tmpSubjects 
	(
		userId						INTEGER UNSIGNED	NOT NULL,
		subject_id					SMALLINT UNSIGNED	NOT NULL,
		min_in_person				DECIMAL (5, 2 )		NULL,
		max_in_person				DECIMAL (5, 2 )		NULL,
		min_online					DECIMAL (5, 2 )		NULL,
		max_online					DECIMAL (5, 2 )		NULL,
		PRIMARY KEY ( userId, subject_id )
	);

	SET @distance = IFNULL( p_distance, 30 );
	SET @start_limit = IFNULL( p_start_limit, 1 );
	SET @offset_limit = IFNULL( p_offset_limit, 200 );

	-- Insert locations near postcode
	INSERT INTO tmpLocation
	SELECT 	"P" as source,
			to_country_id,
    		to_location_id,
    		distance
	FROM    geoDistances gd
	WHERE	gd.from_location_id IN (
	 		SELECT	DISTINCT location_id
	 		FROM	geoPostcodes
	 		WHERE	lc_postcode = p_location
	)
	AND gd.distance < p_distance;

	-- Insert locations from location name
	INSERT INTO tmpLocation
	SELECT 	"L" as source,
			to_country_id,
    		to_location_id,
    		distance
	FROM    geoDistances gd
	WHERE	gd.from_location_id IN (
			SELECT	DISTINCT location_id
			FROM	geo_locations
			WHERE	lc_location = p_location
	)
	AND gd.distance < p_distance;

	-- If count is 0 then we know the location wasnt found
	SELECT COUNT(*) as location_cnt FROM tmpLocation;

	-- Insert into the tmp subject
	INSERT INTO tmpSubjects
	SELECT  us.userId,
			us.subject_id,
			MIN(us.in_person) as min_in_person,
			MAX(us.in_person) as max_in_person,
			MIN(us.online) as min_online,
			MAX(us.online) as max_online
	FROM   	user_subject us
	WHERE  	us.subject_id = p_subject_id
	AND 	( p_level_id = 0 OR us.level_id = p_level_id )
	GROUP BY us.userId, us.subject_id;

--			month(ud.createDate) as joined_month, 
--			year(ud.createDate) as joined_year,
	SELECT	ud.userId, 
			ud.preferredName,
			ud.town,
			ud.countryId,
			ud.gender,
			ud.profileTitle,
			ud.avgRating,
			ud.noRatings,
			ud.tutorsHome,
			ud.tutorTravels,
			ud.teacher,
			ud.student,
			ud.degree,
			ud.dbsVerified,
			ud.repeatStudents,
			ud.hoursTaught,
			TIMESTAMPDIFF( MINUTE, ud.lastOnline, now()) AS last_online_mins,
			ts.min_in_person,
			ts.max_in_person,
			ts.min_online,
			ts.max_online,
			tl.distance,
			uf.userId as favourite,
			DATEDIFF(now(), ud.createDate) as member_days
	FROM	user_details ud
			INNER JOIN tmpSubjects ts ON ud.userId = ts.userId 
			LEFT OUTER JOIN tmpLocation tl		ON	ud.searchLocationId = tl.location_id
			LEFT OUTER JOIN user_favourites uf 	ON  uf.userId = IFNULL(p_user_id, 0)
												AND uf.favouriteUserId = ud.userId
	WHERE   tl.distance IS NOT NULL OR ts.min_online IS NOT NULL
	ORDER BY ud.avgRating DESC, ud.noRatings DESC;
-- 	LIMIT @start_limit, @offset_limit;

	DROP TEMPORARY TABLE IF EXISTS tmpLocation;

	DROP TEMPORARY TABLE IF EXISTS tmpSubjects;

	-- -- If user id is not set then the user is not logged in
	-- IF p_user_id IS NULL THEN

	-- 	IF @post_cnt > 0 THEN

	-- 		SELECT	ud.userId, 
	-- 				ud.preferredName,
	-- 				ud.town,
	-- 				ud.gender,
	-- 				ud.profileTitle,
	-- 				ud.avgRating,
	-- 				ud.noRatings,
	-- 				ud.tutorsHome,
	-- 				ud.tutorTravels,
	-- 				ud.teacher,
	-- 				ud.student,
	-- 				ud.degree,
	-- 				ud.dbsVerified,
	-- 				ud.repeatStudents,
	-- 				ud.hoursTaught,
	-- 				TIMESTAMPDIFF( MINUTE, ud.lastOnline, now()) AS last_online_mins,
	-- 				month(ud.createDate) as joined_month, year(ud.createDate) as joined_year,
	-- 				us.in_person,
	-- 				us.online
	-- 		FROM	user_details ud
	-- 				INNER JOIN user_subject us 	ON 	ud.userId = us.userId
	-- 											AND	us.subject_id = p_subject_id
	-- 											AND us.level_id = p_level_id
	-- 		WHERE	ud.searchLocationId IN (
	-- 		SELECT 	gd.to_location_id
	-- 		FROM    geoDistances gd
	-- 		WHERE	gd.from_location_id IN (
	-- 			SELECT	DISTINCT location_id
	-- 			FROM	geoPostcodes
	-- 			WHERE	lc_postcode = p_location
	-- 		)
	-- 		AND gd.distance < p_distance)
	-- 		LIMIT p_start_limit, p_offset_limit;

	-- 	ELSE

	-- 		SELECT	ud.userId, 
	-- 				ud.preferredName,
	-- 				ud.town,
	-- 				ud.gender,
	-- 				ud.profileTitle,
	-- 				ud.avgRating,
	-- 				ud.noRatings,
	-- 				ud.tutorsHome,
	-- 				ud.tutorTravels,
	-- 				ud.teacher,
	-- 				ud.student,
	-- 				ud.degree,
	-- 				ud.dbsVerified,
	-- 				ud.repeatStudents,
	-- 				ud.hoursTaught,
	-- 				TIMESTAMPDIFF( MINUTE, ud.lastOnline, now()) AS last_online_mins,
	-- 				month(ud.createDate) as joined_month, year(ud.createDate) as joined_year,
	-- 				us.in_person,
	-- 				us.online
	-- 		FROM	user_details ud
	-- 				INNER JOIN user_subject us 	ON 	ud.userId = us.userId
	-- 											AND	us.subject_id = p_subject_id
	-- 											AND us.level_id = p_level_id
	-- 		WHERE	ud.searchLocationId IN (
	-- 		SELECT 	gd.to_location_id
	-- 		FROM    geoDistances gd
	-- 		WHERE	gd.from_location_id IN (
	-- 			SELECT	DISTINCT location_id
	-- 			FROM	geo_locations
	-- 			WHERE	lc_location = p_location
	-- 		)
	-- 		AND gd.distance < p_distance)
	-- 		LIMIT p_start_limit, p_offset_limit;

	-- 	END IF;

	-- ELSE

	-- 	IF @post_cnt > 0 THEN

	-- 		SELECT	ud.userId, 
	-- 				ud.preferredName,
	-- 				ud.town,
	-- 				ud.gender,
	-- 				ud.profileTitle,
	-- 				ud.avgRating,
	-- 				ud.noRatings,
	-- 				ud.tutorsHome,
	-- 				ud.tutorTravels,
	-- 				ud.teacher,
	-- 				ud.student,
	-- 				ud.degree,
	-- 				ud.dbsVerified,
	-- 				ud.repeatStudents,
	-- 				ud.hoursTaught,
	-- 				TIMESTAMPDIFF( MINUTE, ud.lastOnline, now()) AS last_online_mins,
	-- 				month(ud.createDate) as joined_month, year(ud.createDate) as joined_year,
	-- 				us.in_person,
	-- 				us.online
	-- 		FROM	user_details ud
	-- 				INNER JOIN user_subject us 	ON 	ud.userId = us.userId
	-- 											AND	us.subject_id = p_subject_id
	-- 											AND us.level_id = p_level_id
	-- 		WHERE	ud.searchLocationId IN (
	-- 		SELECT 	gd.to_location_id
	-- 		FROM    geoDistances gd
	-- 		WHERE	gd.from_location_id IN (
	-- 			SELECT	DISTINCT location_id
	-- 			FROM	geoPostcodes
	-- 			WHERE	lc_postcode = p_location
	-- 		)
	-- 		AND gd.distance < p_distance)
	-- 		LIMIT p_start_limit, p_offset_limit;

	-- 	ELSE

	-- 		SELECT	ud.userId, 
	-- 				ud.preferredName,
	-- 				ud.town,
	-- 				ud.gender,
	-- 				ud.profileTitle,
	-- 				ud.avgRating,
	-- 				ud.noRatings,
	-- 				ud.tutorsHome,
	-- 				ud.tutorTravels,
	-- 				ud.teacher,
	-- 				ud.student,
	-- 				ud.degree,
	-- 				ud.dbsVerified,
	-- 				ud.repeatStudents,
	-- 				ud.hoursTaught,
	-- 				TIMESTAMPDIFF( MINUTE, ud.lastOnline, now()) AS last_online_mins,
	-- 				month(ud.createDate) as joined_month, year(ud.createDate) as joined_year,
	-- 				us.in_person,
	-- 				us.online
	-- 		FROM	user_details ud
	-- 				INNER JOIN user_subject us 	ON 	ud.userId = us.userId
	-- 											AND	us.subject_id = p_subject_id
	-- 											AND us.level_id = p_level_id
	-- 		WHERE	ud.searchLocationId IN (
	-- 		SELECT 	gd.to_location_id
	-- 		FROM    geoDistances gd
	-- 		WHERE	gd.from_location_id IN (
	-- 			SELECT	DISTINCT location_id
	-- 			FROM	geo_locations
	-- 			WHERE	lc_location = p_location
	-- 		)
	-- 		AND gd.distance < p_distance)
	-- 		LIMIT p_start_limit, p_offset_limit;

	-- 	END IF;

	-- END IF;

END


