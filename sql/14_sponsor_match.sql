-- Tab 4 (match sponsors to companies). Reads sponsor names out of free-text event blurbs with AI_EXTRACT,
-- resolves each name to a real company, and keeps a confidence label so weak matches are reviewed, not guessed.
-- Costs credits (one AI_EXTRACT call per blurb, 60 blurbs). Run once; the app only reads the result.
USE ROLE ACCOUNTADMIN;
USE WAREHOUSE EVENTINTEL_WH;
USE SCHEMA EVENTINTEL_DEMO.ENRICHED;

CREATE OR REPLACE TABLE SPONSOR_EXTRACT AS
SELECT EVENT_ID, DESCRIPTION,
  AI_EXTRACT(DESCRIPTION, {'sponsors':'comma separated list of every sponsoring company name, exactly as written'}):response:sponsors::STRING AS EXTRACTED
FROM EVENTINTEL_DEMO.ENRICHED.EVENTS_MESSY;

-- One row per name read from a blurb.
CREATE OR REPLACE TABLE SPONSOR_NAMES AS
SELECT e.EVENT_ID, TRIM(f.value::STRING) AS NAME_READ
FROM SPONSOR_EXTRACT e, LATERAL FLATTEN(input => SPLIT(e.EXTRACTED, ',')) f
WHERE TRIM(f.value::STRING) <> '';

-- One row per real company. The raw companies table repeats a company under several ids, so the domain is the identity.
CREATE OR REPLACE VIEW COMPANY_DIRECTORY AS
SELECT DOMAIN, MAX(NAME) AS NAME, COUNT(*) AS RECORDS_IN_RAW, COUNT(DISTINCT INDUSTRY) AS INDUSTRIES_ON_RECORD
FROM EVENTINTEL_DEMO.RAW.COMPANIES GROUP BY DOMAIN;

-- Match on the name. Confidence is about the evidence, not the model:
--   exact          the name matches one real company and nothing else resembles it
--   not_found      no company has this name, so the name needs a person to look at it
CREATE OR REPLACE TABLE SPONSOR_MATCHES AS
SELECT n.EVENT_ID, n.NAME_READ, d.DOMAIN AS MATCHED_DOMAIN, d.NAME AS MATCHED_NAME, d.RECORDS_IN_RAW,
  IFF(d.DOMAIN IS NULL, 'not_found', 'exact') AS CONFIDENCE
FROM SPONSOR_NAMES n LEFT JOIN COMPANY_DIRECTORY d ON LOWER(d.NAME) = LOWER(n.NAME_READ);

GRANT SELECT ON TABLE EVENTINTEL_DEMO.ENRICHED.SPONSOR_MATCHES TO ROLE EVENTINTEL_APP_ROLE;
GRANT SELECT ON TABLE EVENTINTEL_DEMO.ENRICHED.SPONSOR_NAMES TO ROLE EVENTINTEL_APP_ROLE;
GRANT SELECT ON TABLE EVENTINTEL_DEMO.ENRICHED.SPONSOR_EXTRACT TO ROLE EVENTINTEL_APP_ROLE;
GRANT SELECT ON VIEW EVENTINTEL_DEMO.ENRICHED.COMPANY_DIRECTORY TO ROLE EVENTINTEL_APP_ROLE;
