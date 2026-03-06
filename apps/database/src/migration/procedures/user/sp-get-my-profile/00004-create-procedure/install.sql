DROP PROCEDURE IF EXISTS `spGetMyProfile`;

CREATE PROCEDURE `spGetMyProfile`
(
  IN p_user_id INT UNSIGNED
)
BEGIN

  -- Account details such as email address and account type
  SELECT accountType, createdAt
  FROM user
  WHERE userId = p_user_id;

  -- Retrieves users details, including their location
  SELECT
    ud.preferredName,
    ud.town,
    l.location,
    ud.profileTitle,
    udu.profileTitle AS profileTitleError,
    ud.photoMediaId,
    ud.videoMediaId,
    ud.tutorsHome,
    ud.tutorTravels,
    ud.tutorOnline,
    ud.teacher,
    ud.student,
    ud.degree,
    ud.dbs,
    ud.dbsVerified,
    ud.avgRating,
    ud.noRatings,
    MONTH(ud.createDate) AS joined_month,
    YEAR(ud.createDate) AS joined_year,
    ud.avgResponse,
    NULL AS response_perc,
    TIMESTAMPDIFF(MINUTE, ud.lastOnline, NOW()) AS last_online_mins
  FROM user_details ud
  LEFT OUTER JOIN user_details_unverified udu ON ud.userId = udu.userId
  LEFT OUTER JOIN geo_locations l
    ON ud.searchLocationId IS NOT NULL
   AND ud.searchLocationId = l.locationId
  WHERE ud.userId = p_user_id;

  -- Retrieves pictures or videos uploaded for profile, including active ids first.
  SELECT
    mp.mediaId,
    mp.userId,
    mp.mediaCatId,
    mp.mediaTypeId,
    mp.slotNo,
    mp.fileSuffix,
    mp.status,
    mp.verifiedBy,
    mpr.comment,
    mpr.rejectedBy
  FROM user_media_profile mp
  LEFT OUTER JOIN user_media_profile_rejection mpr ON mp.mediaId = mpr.mediaId
  LEFT OUTER JOIN user_details ud ON ud.userId = mp.userId
  WHERE mp.userId = p_user_id
    AND (
      mp.mediaCatId IN (1, 2)
      OR mp.mediaId = ud.photoMediaId
      OR mp.mediaId = ud.videoMediaId
    )
  ORDER BY
    CASE
      WHEN ud.photoMediaId IS NOT NULL AND mp.mediaId = ud.photoMediaId THEN 0
      WHEN ud.videoMediaId IS NOT NULL AND mp.mediaId = ud.videoMediaId THEN 1
      ELSE 2
    END,
    mp.slotNo ASC,
    mp.mediaId ASC;

  -- Retrieves tutors certificates and exams.
  SELECT
    ec.certificateId,
    ec.mediaId,
    ec.institute,
    ec.level,
    ec.certificateYear,
    ec.verifiedBy AS verifiedBy,
    e.examId,
    e.subject,
    e.grade,
    ece.comment,
    me.mediaCatId,
    me.mediaTypeId,
    me.fileSuffix,
    me.status AS mediaStatus,
    me.verifiedBy AS mediaVerifiedBy
  FROM user_exam_certificate ec
  LEFT OUTER JOIN user_exam_certificate_error ece ON ec.certificateId = ece.certificateId
  LEFT OUTER JOIN user_exam e
    ON ec.userId = e.userId
   AND ec.certificateId = e.certificateId
  LEFT OUTER JOIN user_media_exam me
    ON ec.userId = me.userId
   AND ec.mediaId = me.mediaId
  WHERE ec.userId = p_user_id
  ORDER BY ec.certificateYear DESC, ec.certificateId DESC, e.examId ASC;

  -- Retrieves the tutors subjects they tutor in
  SELECT s.subjectId, ss.subject, s.subLevelId, sl.levelItem, inPerson, online
  FROM user_subject s
  INNER JOIN sub_subject ss ON s.subjectId = ss.subjectId
  INNER JOIN sub_level_item sl ON s.subLevelId = sl.subLevelId
  WHERE userId = p_user_id
  ORDER BY s.subjectId, sl.subLevelId;

  -- Retrieves the tutors about descriptions
  SELECT userId, aboutYou, experience, methods, verifiedBy, 'O' AS record
  FROM user_about u
  WHERE u.userId = p_user_id
  UNION ALL
  SELECT userId, aboutYouNew, experienceNew, methodsNew, NULL AS verifiedBy, 'N' AS record
  FROM user_about_new u
  WHERE u.userId = p_user_id
  UNION ALL
  SELECT userId, aboutYouError, experienceError, methodsError, NULL AS verifiedBy, 'E' AS record
  FROM user_about_error u
  WHERE u.userId = p_user_id;

  -- Retrieves the languages the user communicates in
  SELECT
    ul.languageId,
    ll.language,
    ul.spokenProficiencyId,
    lsp.proficiency AS spokenProficiency,
    ul.writtenProficiencyId,
    lwp.proficiency AS writtenProficiency,
    ul.native
  FROM user_language ul
  INNER JOIN lan_language ll ON ul.languageId = ll.languageId
  INNER JOIN lan_proficiency lsp ON ul.spokenProficiencyId = lsp.proficiencyId
  INNER JOIN lan_proficiency lwp ON ul.writtenProficiencyId = lwp.proficiencyId
  WHERE userId = p_user_id;

  -- Retrieve the tutors reviews
  SELECT reviewerId, reviewer, rating, review, reviewDate
  FROM user_review
  WHERE userId = p_user_id
  ORDER BY reviewDate DESC;

END;
