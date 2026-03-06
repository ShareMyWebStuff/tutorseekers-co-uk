# TODO - from latest/TutorSeekers-docker

## activity-center

My Profile
Amend Profile
Messages
Profile Visits
Favourites

Account Settings
Verification
Reset Password - email / password accounts
Change Email 
Settings

My Business
Stripe Payments
Tutoring Availability







## Admin Pages

admin/check-about
admin/check-certificate
admin/check-profile-photo
admin/check-profile-video


## Messages



## Profile Favourites

## Profile Visits


## Profile (Members)


## Profile Page About Section

Can you help me create a prompt for codex that creates the following. I have a monorepo with the follow structure Apps/web Apps/database The database ddl deployer and seeding the database scripts Packages/* packages such as db connector

This requirement is for displaying the about section in the users profile page /member/{userId}/profile and being able to click the Edit button on the about you section to be taken to a page that allows you to update the about you section.

The about you section consists of three parts. 
About you - where the tutor can describe themselves e.g. they work in an award winning school.
Teaching Experience - their experience they have gained from tutoring or teaching
Teaching Methods - the methods they use to teach and interact with students.

All of these can be blank or set. If they are blank or data does not exist for them then of the profile page it says "No about information has been entered.

Profile Page

When it loads it will need to get the persons details which is done by calling the spGetMyProfile MySQL procedure using there userId from the betterauth session data.

This stored predure calls this

	SELECT userId, aboutYou, experience, methods, verifiedBy, 'O' as record
	FROM   user_about u
	WHERE u.userId = p_user_id
	union all
	SELECT userId, aboutYouNew, experienceNew, methodsNew, null as verifiedBy, 'N' as record
	FROM   user_about_new u
	WHERE u.userId = p_user_id
	union all
	SELECT userId, aboutYouError, experienceError, methodsError, null as verifiedBy, 'E' as record
	FROM   user_about_error u
	WHERE u.userId = p_user_id;

If record is O it means their about details are verified, if N it means they havent been verified, if E it means admin have rejected this and these are the reasons so user_about_new will have an error message on the user_about_error if a field on error is empty or the row doesnt exist it means there is no error (an error only exists if there is text. These need to be visible in the profile page about you section.

About Page

This will display a title such as "This is where you get to sell yourself. Why should a parent / student use you". 

On loading you will need to query the user_about, user_about_new and user_about_error. If a row exists on user_about_new then any corresponding data on user_about_error should be shown below. 
There are three sections about you, experience, methods. There are three inputs shown on a screen shot, data from the new table is shown, if no row exists on this table them we show what is on user_about.

The data should be validated using zod so it does not exceed the table size.

When the user clicks save on this screen we call the procedure sp_user_about_save to save the data.

If the user has changed the data and pressed the back button, then the user is asked if they should discard their changes or save them.


## Profile Page Languages Section

Can you help me create a prompt for codex that creates the following. I have a monorepo with the follow structure Apps/web Apps/database The database ddl deployer and seeding the database scripts Packages/* packages such as db connector

This requirement is for displaying the languages section in the users profile page /member/{userId}/profile and being able to click the Edit button on the languages section to be taken to a page that allows you to update the languages section. I do not want any other sections on the profile page changed.






Profile Page

When the profile page loads it calls a stored procedure and part of that is to select the languages a person can speak and their proficiency. The select statement is shown below

    SELECT	ul.languageId, ll.language, ul.spokenProficiencyId, lsp.proficiency as spokenProficiency, ul.writtenProficiencyId, lwp.proficiency as writtenProficiency, ul.native 
	FROM	user_language ul
			INNER JOIN lan_language ll ON	ul.languageId = ll.languageId
			INNER JOIN lan_proficiency lsp ON	ul.spokenProficiencyId = lsp.proficiencyId
			INNER JOIN lan_proficiency lwp ON	ul.writtenProficiencyId = lwp.proficiencyId
	WHERE	userId = p_user_id;

If no data is returned show Languages section as is with No Languages Entered. Otherwise display the languages returned.

If the Edit button is pressed we goto the language page at /member/{userId}/profile/languages

Languages Page

Title, something like. List the languages you speak. Other languages can make you more appealing

There is an attached screen shot

There are 4 dropdowns. Language, Native Language, Spoken Proficiency and Written Proficiency.
The languages are taken from the lan_labguages table, a not selected item may need to be added
The reading / writing proficiencies come from the lan_proficiency table, a not selected value may need to be added.
Native language is No or Yes, the default should be No

Add Language - will add the language, reset the dropdowns to Not Selected and if the saving of the language is successful then its displayed in the list beneath, but a language and proficiencys should be selected

Delete button on the list - this will remove the language from the list and delete it from the user_languages table.

back takes the user to their profile page.

I would like to add the popup, save cancel popup from about if the user has changed a dropdown from the default and they try to go back.










Profile Page

When the profile page loads it calls a stored procedure and part of that is to select the subjects a person teaches. The select statement is shown below

	SELECT s.subjectId, ss.subject, s.subLevelId, sl.levelItem, inPerson, online 
	FROM   user_subject s
       INNER JOIN sub_subject ss ON s.subjectId = ss.subjectId
       INNER JOIN sub_level_item sl ON s.subLevelId = sl.subLevelId
	WHERE	userId = p_user_id
	ORDER BY s.subjectId, sl.subLevelId;

If no data is returned subjects taught setcion as is with No subjects entered. Otherwise display the subjects returned.

If the Edit button is pressed we goto the language page at /member/{userId}/profile/subjects

Subjects Page

When the subject page is loaded it will retrieve all the users subjects like the profile page. They are displayed on the list at the bottom but have a deletye button. If the delete button is pressed the subject is deleted from the user_subjesct table.

The select subject is a subject select like the landing page has. Once you select a subject the levels box beneath lists the levels at which they teach, they can select one or more of these. Enter an in person rate £ and / or an online rate. If a subject is selected, one or more levels and a rate or both, then when the user presses the Add button these details subject rates will be added too the user_subject table, a row per level. Once saved the list at the bottom will be updated.

The save button is not needed on the uploaded screen

back takes the user to their profile page.

I would like to add the popup, save cancel popup from about if the user has changed a dropdown from the default and they try to go back.







QUQALIFICATIONS

Can you help me create a prompt for codex that creates the following. I have a monorepo with the follow structure Apps/web Apps/database The database ddl deployer and seeding the database scripts Packages/* packages such as db connector

Build a “Qualifications” module for a member profile (UI-library agnostic, can be implemented with shadcn or equivalent components).

Context
- This is part of `/member/:memberId/profile`.
- The profile page has a Qualifications section with an “Edit” action.
- The full qualifications management flow lives on dedicated routes/pages.

Required routes
- `/member/:memberId/profile` (summary card/section)
- `/member/:memberId/profile/qualifications` (list/manage certificates)
- `/member/:memberId/profile/qualifications/add` (create certificate + exams)
- `/member/:memberId/profile/qualifications/:certificateId/edit` (edit existing certificate + exams)

Core data model
- Certificate: `certificateId`, `institute`, `level`, `certificateYear`, `status` (`Unverified | Verified | In Error`), optional admin `comment`, linked uploaded certificate media, `exams[]`.
- Exam: `subject`, `grade`.

Profile summary behavior
- Show a table-style summary of qualifications (institute, level, subject, year, grade).
- “Edit” navigates to the qualifications management page.

Qualifications management page behavior
- Show all certificates in a table with columns: institute, level, year, verification status, actions.
- “Add” navigates to add page.
- Edit action available for Unverified/In Error records.
- Verified records are read-only (no edit, still allow delete if your policy allows).
- If status is “In Error”, display admin comment as contextual help (tooltip or inline).
- Delete removes certificate + related exams + associated upload record and refreshes the list.

Add/Edit qualification behavior
- 3-step UX:
- Upload certificate file (single file, image or supported document type).
- Enter certificate overview: institute, level, year.
- Enter exams: multiple subject/grade pairs with add/remove.
- Show completion indicators for the 3 steps.
- In edit mode, preload existing values and show any admin error message.
- Prevent duplicate subject+grade entries.
- New unsaved exams can be removed immediately; existing exams should be marked for deletion until save.

Validation rules (high level)
- Institute required, max ~100 chars.
- Level required, max ~25 chars.
- Year required, numeric, not in future, reasonably recent.
- Exam subject required, max ~80 chars.
- Exam grade required, max ~20 chars.
- Add mode requires file + overview + at least one exam before save.

Save flow
- Use an authenticated server endpoint/action.
- Send changed flags so updates can be partial (certificate file changed, overview changed, exams changed).
- If file changed, generate/return signed upload URL and upload file from client.
- Persist certificate + exams atomically as much as possible.
- Revalidate/refetch qualifications view after save/delete.
- Show toast notifications for success/failure.

Non-functional expectations
- Keep implementation componentized.
- Use optimistic but safe UX (disable save when invalid).
- Handle auth/ownership checks on server.
- Keep wording generic so UI library components can be swapped easily.


Profile Page

When the profile page loads it calls a stored procedure and part of that is to select the qualifications a person teaches. The select statement is shown below

	SELECT 	ec.institute, ec.level, ec.certificateYear, e.subject, e.grade, ece.comment
	FROM 	user_exam_certificate ec
			LEFT OUTER JOIN user_exam_certificate_error ece ON ec.certificateId = ece.certificateId
			INNER JOIN user_exam e 	ON 	ec.userId        = e.userId
									AND	ec.certificateId = e.certificateId
	WHERE	ec.userId = p_user_id
	ORDER BY certificateYear DESC;

If no data is returned qualification section as is with No qualifications entered. Otherwise display the qualifications returned.

If the Edit button is pressed we goto the language page at /member/{userId}/profile/qualifications


Qualifications Page

When the qualification page is loaded it will retrieve all the users qualifications like the profile page. They are displayed on the list . 

back takes the user to their profile page.

The add button takes us to the /member/{userId}/profile/qualifications/add page. 


Qualifications Add Page

This handles retrieving a local file for upload to S3 bucket (sensitive), retrieves data from a popup for the institute details and a list of exams at the institute.

There is a button next to these
1. Upload your exam certificate - button called upload o
2. Enter the institute on the certificate - buitto
3. Enter the exams from the certificate

Beneath this 
There is a list showing what stages the user has competed

Back - takes the user back to the qualification screen and if a file has been uploaded, Institute entered or Exams entered we prompt like the other screens id they want to continue, cancel or discard.

1. Upload Click - a popup to allow the user to select a file. 
2. Add - a popup is shown where the user can enter the institute, level and certificate year. The certifi cate year is a scroll dropdown showing each year from 1950 to now, the level needs to be 1 character to 20, the institute is free text of of 3 characters to 100. There is a save and close box, close discards the data and retruns to the calling screen, save passes the data back to the calling screen. The calling screen changes the status to a tick.
3. Add the exams on the certificate

As they are eentered they have a tick added.

The save button can be clicked when all the items have a tick. This saves the details to the database and uploads the file to the S3 bucket


I have a different project and I want you to create a highlevel prompt that documents the functionality from the app/member/[memberId]/profile page from the Qualifications section.

I want it written at a high level so you will interpret some of the data as I am usibng different libraries like shadcn.

I want the popup capture.






I would like you to create a generic page /members/{memberId}/profile/media/[mediaCat]/view. This page can only be called by an authenticated user. This page can be called from many different places and has a back button, this button returns us to where we called the page from.

There are 10 media categories and this number may change

PROFILE_PHOTO=1,
TUTOR_VIDEO=2,
PROOF_OF_ID=3,
PROOF_OF_ADDRESS=4,
DBS=5,
AUTH_PHOTO=6,
REFERENCES=7,
EXAM_CERTIFICATE=8,
RECEIPTS=9
TRAINING_VIDEOS=10
TRAINING_PHOTOS=11

There are many categories
    PROFILE_PHOTO=10,
    PROFILE_VIDEO=20,
    ID_PASSPORT=30,
    ID_DRIVING_LICENCE=31,
    ADDR_DRIVING_LICENCE=40,
    ADDR_COUNCIL_TAX=41,
    ADDR_UTILITY=42,
    ADDR_BANK=43,
    ADDR_CREDIT_CARD=44,
    ADDR_CREDIT_UNION=45,
    ADDR_TENANCY=46,
    ADDR_MORTGAGE=47,
    ADDR_BENEFIT=48,
    ADDR_HMRC_TAX=49,
    ADDR_DWP=50,
    DBS=60,
    AUTH_PHOTO=70,
    REFERENCE=80,
    EXAM_CERTIFICATE=90
    TUTOR_RECEIPTS=100
    TRAINING_VIDEOS=110
    TRAINING_PHOTOS=120

Here is a list of the the media types that below to media categories.
PROFILE_PHOTO       - PROFILE_PHOTO
TUTOR_VIDEO         - PROFILE_VIDEO
PROOF_OF_ID         - ID_PASSPORT, ID_DRIVING_LICENCE
PROOF_OF_ADDRESS    - ADDR_DRIVING_LICENCE, ADDR_COUNCIL_TAX, ADDR_UTILITY, ADDR_BANK, ADDR_CREDIT_CARD, ADDR_CREDIT_UNION, ADDR_TENANCY, ADDR_MORTGAGE, ADDR_BENEFIT, ADDR_HMRC_TAX, ADDR_DWP
DBS                 - DBS
AUTH_PHOTO          - AUTH_PHOTO
REFERENCES          - REFERENCE
EXAM_CERTIFICATE    - EXAM_CERTIFICATE
RECEIPTS            - TUTOR_RECEIPTS
TRAINING_VIDEOS     - TRAINING_VIDEOS
TRAINING_PHOTOS     - TRAINING_PHOTOS

PROOF_OF_ADDRESS    - ADDR_DRIVING_LICENCE, ADDR_COUNCIL_TAX, ADDR_UTILITY, ADDR_BANK, ADDR_CREDIT_CARD, ADDR_CREDIT_UNION, ADDR_TENANCY, ADDR_MORTGAGE, ADDR_BENEFIT, ADDR_HMRC_TAX, ADDR_DWP

Now if an ID_PASSPORT have been uploaded for PROOF_OF_ID then  cannot be uploaded for PROOF_OF_ADDRESS and the other way round.
    

Each media category will be stored in a different bucket, the bucket name depends on the environment. The name of the file in the bucket will be shown where {mediaId} comes from a unique identifier in the database created just before the file is uploaded to the bucket. {userId} is from the authentication session. A media category will have at least one media type in it. A user can upload a set number of media type files into slots. {extension} is if the file is jpeg png etc.

PROFILE_PHOTO       bucket: tutorseekers-co-uk-{env}-public             filename: /photo/{userId}/{mediaCatId}/{mediaTypeId}/{mediaId}.{extension}              Number of files allowed to upload: 5
TUTOR_VIDEO         bucket: tutorseekers-co-uk-{env}-public             filename: /video/{userId}/{mediaCatId}/{mediaTypeId}/{mediaId}.{extension}              Number of files allowed to upload: 2
PROOF_OF_ID         bucket: tutorseekers-co-uk-{env}-sensitive          filename: /proofOfId/{userId}/{mediaCatId}/{mediaTypeId}/{mediaId}.{extension}          Number of files allowed to upload: 2
PROOF_OF_ADDRESS    bucket: tutorseekers-co-uk-{env}-sensitive          filename: /proofOfAddress/{userId}/{mediaCatId}/{mediaTypeId}/{mediaId}.{extension}     Number of files allowed to upload: 2
DBS                 bucket: tutorseekers-co-uk-{env}-sensitive          filename: /dbs/{userId}/{mediaCatId}/{mediaTypeId}/{mediaId}.{extension}                Number of files allowed to upload: 3
AUTH_PHOTO          bucket: tutorseekers-co-uk-{env}-sensitive          filename: /authPhoto/{userId}/{mediaCatId}/{mediaTypeId}/{mediaId}.{extension}          Number of files allowed to upload: 1
REFERENCES          bucket: tutorseekers-co-uk-{env}-sensitive          filename: /references/{userId}/{mediaCatId}/{mediaTypeId}/{mediaId}.{extension}         Number of files allowed to upload: 4
EXAM_CERTIFICATE    bucket: tutorseekers-co-uk-{env}-sensitive          filename: /examCertificates/{userId}/{mediaCatId}/{mediaTypeId}/{mediaId}.{extension}   Number of files allowed to upload: 10
RECEIPTS            bucket: tutorseekers-co-uk-{env}-private-docs       filename: /receipts/{userId}/{mediaCatId}/{mediaTypeId}/{mediaId}.{extension}           Number of files allowed to upload: unlimited (null)
TRAINING_VIDEOS     bucket: tutorseekers-co-uk-{env}-training-videos    filename: /videos/{userId}/{mediaCatId}/{mediaTypeId}/{mediaId}.{extension}             Number of files allowed to upload: unlimited (null)
TRAINING_PHOTOS     bucket: tutorseekers-co-uk-{env}-training-videos    filename: /photos/{userId}/{mediaCatId}/{mediaTypeId}/{mediaId}.{extension}             Number of files allowed to upload: unlimited (null)


Save Process - add new media , phot or video

We know the media category and media type. When a user clicks save to upload a file we insert into the user_media table, this will generate a unique identify (mediaId).

We then construct a file name as above, create a signed url and upload the file

Display a message stating the file has been uploaded.

If there is a failure the database insert should be deleted


Media View Page

The main media upload page is /members/{memberId}/profile/media/[mediaCat]/view

This page can only be called with the following media categories PROFILE_PHOTO=1,
TUTOR_VIDEO=2,
PROOF_OF_ID=3,
PROOF_OF_ADDRESS=4,
DBS=5,
AUTH_PHOTO=6,
RECEIPTS=9
TRAINING_VIDEOS=10
TRAINING_PHOTOS=11

This is where you can see what you have uploaded and its status

The page structure will be
- Title
- Description, could be several paragraphs
- Slots
- navigation buttons

There are two buttons at the bottom of the card, left Back which goes back to where this was called from, Add button which takes you to the /members/{memberId}/profile/media/[mediaCat]/add page. The add button is disabled if the maximum number of uploads have taken place. If media is uploaded then we save and return to the previos page (view).

Slots if there have been any photos or videos uploaded for this media type show the image, video, with icon buttons. A delete button will prompt to see if you want to delete it, Okay will delete it and the database row. Make active will select the photo as your profile photo. Clicking the photo or video slot will show you the photo enlarged or play the video full screen.
Slots are not show of the media categories RECEIPTS, TRAINING_PHOTOS and TRAINING_VIDEOS

View Page

The page will be displayed slightly differently for each of the categories. In slots I will list the buttons that should be shown in the slot.

If you have uploaded ID_DRIVING_LICENCE for PROOF_OF_ID you cannot upload ADDR_DRIVING_LICENCE for PROOF_OF_ADDRESS

PROFILE_PHOTO 

Title: Profile Photos
Description:
An uploaded photo will be displayed on your profile and along side any comments you make.

You can add a new profile photo, select which one is active or delete one.

Slots: Delete icon button and make active icon button.


TUTOR_VIDEO 

Title: Profile Videos
Description:
You can add a video to your profile. This is an excellent way for you to tell students / parents why they should pick you.

Videos are limited to 100Mb, the greater definition you use to record the video the shorter the video will be. A 4K video is 4 times the size of a HD video. If you need to compress a video there are many websites out there that can do this for free (search for Video compressor).

Slots: Delete icon button and make active icon button.

PROOF_OF_ID 

Title: Proof of Identity
Description:
We take security seriously. To ensure you are who you say you are we require that you upload photo ID To ensure you are who you say you are we require that you upload photo ID so that we can identify you and proof of your address. Photo ID can be either your passport or your driving licence, your driving licence can also be used for your address, but it will not be accepted for both.

Once your ID has been verified it will be stored in a secure location and will be shown as verified below.

Photo ID can either be a passport or driving licence, we also also required to verify your address. Your driving licence can be used as photo ID or address verification, but not both.

Slots: Delete icon button

PROOF_OF_ADDRESS

Title: Proof of Identity
Description:
We require proof of your address, this is all part of ensuring tutors are who they say they are in case of safeguarding issues. To upload a copy

To verify your address you will need to upload one of the specified document types shown below on the dropdown. You can only use your driving licence once, either to verify your photo ID or proof of address.

To upload your proof of address. Please select the type of document you want to upload, use the drag and drop to select the document, then press the upload button.

Slots: Delete icon button


DBS
Title: DBS
Description:
To verify your enhanced DBS you will need to upload the document. Our team will check the DBS and set it to verified. Tutors with a verified DBS are more likely to be selected.

Either drag a file to the drag and drop bar below, or click the bar to select an image of your DBS.

Slots: Delete icon button

AUTH_PHOTO

Title: Authentication Photo
Description:
To authenticate your profile we need to see a photo uploaded of you with the text below written on a piece of paper...

Either drag a file to the drag and drop bar below, or click the bar to select aa photo to upload.

Slots: Delete icon button


EXAM_CERTIFICATE

Title: Exam Certificate
Description:
Exam upload...

Slots: Delete icon button

RECEIPTS
Title: Exam Certificate
Description:
Exam upload...

TRAINING_VIDEOS
Title: Training videos
Description:
Training videos...

TRAINING_PHOTOS
Title: Training photos
Description:
Training photos...





tutorseekers-co-uk-{env}-public
tutorseekers-co-uk-{env}-training-videos
tutorseekers-co-uk-{env}-sensitive
tutorseekers-co-uk-{env}-private-docs
tutorseekers-co-uk-{env}-data-imports
tutorseekers-co-uk-{env}-logs






After the geo data is loaded I would like you to run the following 


TRUNCATE TABLE geo_countries;
INSERT INTO geo_countries SELECT * FROM import_countries;

INSERT INTO import_city_differences ( city_id, status, moved )
        SELECT  gc.city_id, 'U' AS status, CASE WHEN gc.latitude != ic.latitude OR gc.longitude != ic.longitude THEN 'Y' ELSE 'N' END AS moved
        FROM	geo_cities gc
                INNER JOIN import_cities ic ON gc.city_id = ic.geoname_id
        WHERE	gc.city_name    != ic.search_name
        OR      gc.country_code != ic.country_code
        OR      gc.latitude     != ic.latitude
        OR      gc.longitude    != ic.longitude;
    
INSERT INTO geo_cities ( city_id, city_name, country_code, latitude, longitude, geo_location )
    SELECT  ic.geoname_id, ic.search_name, ic.country_code, ic.latitude, ic.longitude, ST_SRID(POINT(ic.longitude, ic.latitude), 4326) AS geo_location
    FROM	import_cities ic
            LEFT OUTER JOIN geo_cities gc ON gc.city_id = ic.geoname_id
    WHERE   gc.city_id IS NULL;

INSERT INTO import_city_differences ( city_id, status, moved )
    SELECT  gc.city_id, 'D' AS status, 'N' AS moved
    FROM	geo_cities gc
            LEFT OUTER JOIN import_cities ic ON gc.city_id = ic.geoname_id
    WHERE   ic.search_name IS NULL;

UPDATE  geo_cities gc
    INNER JOIN import_cities ic ON gc.city_id = ic.geoname_id
    INNER JOIN import_city_differences icd ON gc.city_id = icd.city_id
                                            AND icd.status = 'U'
    SET   	gc.city_name    = ic.search_name,
            gc.country_code = ic.country_code,
            gc.latitude     = ic.latitude,
            gc.longitude    = ic.longitude;

DELETE
    FROM    gc
    USING 	geo_cities gc
            INNER JOIN import_cities ic ON gc.city_id = ic.geoname_id
            INNER JOIN import_city_differences icd 	ON 	gc.city_id = icd.city_id
                                                    AND	icd.status = 'D';

TRUNCATE TABLE geo_locations;

INSERT INTO geo_locations ( location, country_code, city_postcode, city_id, latitude, longitude, north_lat, south_lat, east_long, west_long )
    SELECT	search_name, country_code, 'C', geoname_id, latitude, longitude, north_lat, south_lat, east_long, west_long
    FROM	import_cities;

INSERT INTO geo_locations ( location, country_code, city_postcode, city_id, latitude, longitude, north_lat, south_lat, east_long, west_long )
    SELECT  CONCAT (postcode, CASE WHEN search_name = '' THEN '' ELSE CONCAT(' ( ', search_name, ' )') END) AS location, 
            country_code, 'S', NULL, latitude, longitude, north_lat, south_lat, east_long, west_long
    FROM	import_partials;

INSERT INTO geo_locations ( location, country_code, city_postcode, city_id, latitude, longitude, north_lat, south_lat, east_long, west_long )
    SELECT  CONCAT (postcode, CASE WHEN search_name = '' THEN '' ELSE CONCAT(' ( ', search_name, ' )') END) AS location, 
            country_code, 'S', NULL, latitude, longitude, north_lat, south_lat, east_long, west_long
    FROM	import_postcodes;










