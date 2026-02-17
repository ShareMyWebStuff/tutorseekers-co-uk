--
-- Creates the sub_category table that contains all the subjects
--

CREATE TABLE IF NOT EXISTS sub_category (

	categoryId						INTEGER UNSIGNED	NOT NULL,
	category			  			VARCHAR(50)			NOT NULL,
	area			    			VARCHAR(50)			NOT NULL,
	subArea			    			VARCHAR(50)			NULL,
	PRIMARY KEY (categoryId),
	INDEX idx_sub_category_category (category, area, subArea)

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE utf8mb4_0900_ai_ci;
