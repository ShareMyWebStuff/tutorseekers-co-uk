--
-- Creates the import_cities table for loading data files into
--
CREATE TABLE IF NOT EXISTS import_cities (
    geonameId          INT             NOT NULL    PRIMARY KEY,
    name                VARCHAR(200),
    searchName         VARCHAR(200)    NOT NULL    DEFAULT(''),
    countryCode        CHAR(2),
    admin1Code         VARCHAR(20),
    admin2Code         VARCHAR(80),
    admin3Code         VARCHAR(20),
    admin4Code         VARCHAR(20),
	latitude            DECIMAL(10,6),
	longitude           DECIMAL(10,6),

    northLat           DECIMAL(10,6)	NULL,
    southLat           DECIMAL(10,6)	NULL,
    eastLong           DECIMAL(10,6)	NULL,
    westLong           DECIMAL(10,6)	NULL,
    modificationDate BIGINT,
    
	geoLocation 		POINT SRID 4326 NOT NULL,
    SPATIAL INDEX(geoLocation),

    status              CHAR(1)         NOT NULL    DEFAULT('N')

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE utf8mb4_unicode_ci;
