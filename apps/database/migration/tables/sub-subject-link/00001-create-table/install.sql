--
-- Creates the sub_subject_link table that contains all the subjects
--

CREATE TABLE IF NOT EXISTS sub_subject_link (

	subjectId					INTEGER	UNSIGNED	    	NOT NULL,
	categoryId		   			INTEGER UNSIGNED		NOT NULL,	-- uniquely identifies the subject level
	levelId		    			INTEGER UNSIGNED		NOT NULL,
	PRIMARY KEY ( subjectId, categoryId )

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE utf8mb4_0900_ai_ci;
