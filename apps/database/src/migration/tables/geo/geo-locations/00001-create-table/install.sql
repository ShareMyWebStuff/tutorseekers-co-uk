--
-- Creates the geo_locations table that contains all the locations (cities, partial postcodes and postcodes)
--
CREATE TABLE IF NOT EXISTS geo_locations (
    locationId 	INT 			NOT NULL AUTO_INCREMENT	 PRIMARY KEY,	-- unique id
    location 		VARCHAR(200) 	NOT NULL,					-- city name or postcode
	countryCode 	CHAR(2)			NOT NULL,					-- country code
    cityPostcode	CHAR(1)			NOT NULL,					-- whether its a city or postcode

    cityId			INT 			NULL,					    -- city unique id

	-- Where the location is
	latitude DECIMAL(10,6),
	longitude DECIMAL(10,6),

	-- 15 mile border around the location
    northLat DECIMAL(10,6)		NULL,
    southLat DECIMAL(10,6)		NULL,
    eastLong DECIMAL(10,6)		NULL,
    westLong DECIMAL(10,6)		NULL,
    
	INDEX idx_location (location),
	INDEX idx_country_location (countryCode, cityPostcode, location)

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE utf8mb4_unicode_ci;
