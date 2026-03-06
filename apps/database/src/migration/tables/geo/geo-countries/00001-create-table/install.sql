--
-- Creates the geo_countries table that contains all the countries in the world
--
-- countryId   is the geoname id
-- ctryCode    2 character code
-- iso3         the iso 3 character code for the country
-- country      the name of the country
CREATE TABLE IF NOT EXISTS geo_countries
(
    countryId              INTEGER UNSIGNED     NOT NULL,
    ctryCode               CHAR(2)              NOT NULL,
    iso3                   CHAR(3)              NOT NULL,
    country                VARCHAR(50)          NOT NULL,

    PRIMARY KEY (ctryCode)
) ENGINE=MyISAM DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
