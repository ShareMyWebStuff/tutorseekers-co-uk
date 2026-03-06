--
-- Creates the sub_level_item table that contains all the subject levels
--

CREATE TABLE IF NOT EXISTS sub_level_item (

	subLevelId          INTEGER UNSIGNED       	NOT NULL	AUTO_INCREMENT PRIMARY KEY, 
	levelId		    	INTEGER UNSIGNED		NOT NULL,	-- uniquely identifies the subject level
	levelItem			VARCHAR(50)				NOT NULL,
	orderAsc			SMALLINT UNSIGNED		NOT NULL

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE utf8mb4_0900_ai_ci;
