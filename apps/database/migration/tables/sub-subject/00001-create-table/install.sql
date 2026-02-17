--
-- Creates the sub_subject table that contains all the subjects
--

CREATE TABLE IF NOT EXISTS sub_subject (

	subjectId			        INTEGER UNSIGNED	NOT NULL,
	subject						VARCHAR(50)			NOT NULL,
	PRIMARY KEY ( subjectId ),
	INDEX idx_subject ( subject )

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE utf8mb4_0900_ai_ci;

