--
-- Creates the import_partials table used to load partial postcode data files
--
CREATE TABLE IF NOT EXISTS import_partials (
    postcode        VARCHAR(200),
    placeName      VARCHAR(200)    NOT NULL    DEFAULT(''),
    searchName     VARCHAR(200)    NOT NULL    DEFAULT(''),
    countryCode    CHAR(2),
    nearestPlace   INT NULL,
	latitude        DECIMAL(10,6),
	longitude       DECIMAL(10,6),
    northLat       DECIMAL(10,6)	NULL,
    southLat       DECIMAL(10,6)	NULL,
    eastLong       DECIMAL(10,6)	NULL,
    westLong       DECIMAL(10,6)	NULL,
    status          CHAR(1)         NOT NULL    DEFAULT('N')

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE utf8mb4_unicode_ci;
