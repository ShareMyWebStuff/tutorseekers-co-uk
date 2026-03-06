CREATE PROCEDURE `spUserProfile`
				(
					IN	p_user_id		INT UNSIGNED
				)
BEGIN

	-- Account details such as email address and account type
    SELECT userId, email, tutor_acc, student_acc, parent_acc, admin_acc, google_acc, google_id, google_email, validated, validated_email, validated_mobile, verified, id_verified, photo_verified, id_photo_verified, addr_verified, dbsVerified, refs_verified, createDate  FROM userLogin WHERE userId = p_user_id;

	-- Retrieves users details, including their location
    SELECT 	ud.title, ud.firstname, ud.lastname, ud.preferredName, ud.gender, ud.address1, ud.address2, ud.town, ud.county, ud.postcode, ud.countryId, ud.phone, ud.mobile, 
	ud.profileTitle, udu.profileTitle as profile_title_error, ud.photoMediaId, ud.videoMediaId, ud.searchLocationId, 
	ud.tutorsHome, ud.tutorTravels, ud.tutorOnline, ud.teacher, ud.student, ud.degree, ud.dbs, ud.dbsVerified,
	l.location, TIMESTAMPDIFF( MINUTE, createDate, now()) as creation_mins, TIMESTAMPDIFF( MINUTE, lastOnline, now()) AS last_online_mins
    FROM 	user_details ud
			LEFT OUTER JOIN user_details_unverified udu	ON	ud.userId = udu.userId
		    LEFT OUTER JOIN geo_locations l ON	ud.searchLocationId IS NOT NULL
										    AND	ud.searchLocationId = l.location_id
    WHERE ud.userId = p_user_id;

	-- Retrieves an pictures or videos they have uploaded to be displayed on their profile
	SELECT	mp.mediaId, mp.mediaCatId, mp.mediaTypeId, mp.slotNo, mp.fileSuffix, mp.status, mp.verifiedBy, mpu.comment as error_comment
	FROM	user_media mp
			LEFT OUTER JOIN user_media_unverified mpu ON mp.mediaId = mpu.mediaId
	WHERE	mp.userId = p_user_id
	AND		mp.mediaTypeId IN (1, 2);

	-- Retrieves there qualifications
    SELECT	qi.institute_id, qi.institute, qi.latest_qual_year, q.qualification_id, q.subject, q.level, q.grade, q.qual_year
    FROM	userQualificationInstitute qi
	    	LEFT OUTER JOIN userQualification q	ON  qi.userId   = q.userId
													AND qi.institute_id = q.institute_id
    WHERE qi.userId = p_user_id 
    ORDER BY latest_qual_year DESC;

	-- Retrieves the tutors subjects they tutor in
    SELECT subject_id, subject_category_id, active, rate1, rate2, rate3, rate4, rate5, rate6 FROM user_subject WHERE userId = p_user_id;

	-- Retrieves the languages the user communicates in
    SELECT languageId, spoken_proficiency_id, written_proficiency_id, native FROM user_language WHERE userId = p_user_id;

	-- Retrieves the tutors about descriptions
    SELECT	a.aboutYou, a.about_you_verified, a.experience, a.experience_verified, a.methods, a.methods_verified, a.verifiedBy, 
			au.aboutYou as aboutYouError, au.experience as experienceError, au.methods as methodsError
    FROM	user_about a
			LEFT OUTER JOIN userAboutUnverified au ON a.userId = au.userId
    WHERE	a.userId = p_user_id;

	-- Retrieves the tutors media for account verification
	SELECT	mv.mediaId, mv.mediaCatId, mv.mediaTypeId, mv.slotNo, mv.fileSuffix, mv.issCtryId, mv.dbsNo, mv.issueExpiryDt, mv.status, mv.verifiedBy, mvu.comment  as error_comment
	FROM	mediaVerifyId mv
			LEFT OUTER JOIN mediaVerifyIdUnverified mvu ON mv.mediaId = mvu.mediaId
	WHERE	mv.userId = p_user_id;

	-- Retrieve references entered
	SELECT	rr.referenceId, rr.title, rr.firstname, rr.lastname, rr.email, rr.status, rr.lastSent, rr.sentCount, rr.verifiedBy
	FROM	user_reference_requested rr
	WHERE	rr.userId	= p_user_id;

END


