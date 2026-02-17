--
-- Creates the sub_level_title table that contains all the subject levels
--

CREATE TABLE IF NOT EXISTS sub_level_title (

	levelId		    	INTEGER UNSIGNED		NOT NULL,
	levelLabel			VARCHAR(50)				NOT NULL,
	levelTitle			VARCHAR(50)				NOT NULL,
	INDEX idx_levelLabel ( levelLabel)

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE utf8mb4_0900_ai_ci;
