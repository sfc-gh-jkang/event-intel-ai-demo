USE ROLE ACCOUNTADMIN;
USE WAREHOUSE EVENTINTEL_WH;
USE SCHEMA EVENTINTEL_DEMO.ENRICHED;

-- Ground truth parsed from the templated description (template known to the generator)
CREATE OR REPLACE VIEW EVENT_TRUTH AS
SELECT EVENT_ID, DESCRIPTION, CATEGORY,
  REGEXP_SUBSTR(DESCRIPTION, ' on (.+), aimed at', 1, 1, 'e', 1) AS TOPIC,
  REGEXP_SUBSTR(DESCRIPTION, 'aimed at (.+)\\. Sponsored', 1, 1, 'e', 1) AS AUDIENCE
FROM EVENTINTEL_DEMO.RAW.EVENTS;

-- Sample of 120 events for the live pipeline (cost-bounded)
CREATE OR REPLACE VIEW EVENTS_SAMPLE AS
SELECT t.* FROM EVENT_TRUTH t WHERE t.EVENT_ID <= 120;

-- Messy rewrites: same facts, free-form wording (generated once, then frozen)
CREATE TABLE IF NOT EXISTS EVENTS_MESSY AS
SELECT EVENT_ID, TOPIC, AUDIENCE,
  TRIM(AI_COMPLETE('claude-haiku-4-5',
    'Rewrite this event blurb as a messy, marketing-style paragraph. Keep these two facts but never use the exact phrases "aimed at" or "gathering in": the topic is "' || TOPIC || '" and the audience is "' || AUDIENCE || '". Max 50 words. Output only the paragraph.\n\n' || DESCRIPTION)::STRING, '"') AS DESCRIPTION
FROM EVENTS_SAMPLE WHERE EVENT_ID <= 60;

-- AI Functions enrichment as a Dynamic Table (full refresh; AI functions are non-incremental)
CREATE OR REPLACE DYNAMIC TABLE EVENTS_ENRICHED
  TARGET_LAG = '1 day' WAREHOUSE = EVENTINTEL_WH REFRESH_MODE = FULL
AS
SELECT EVENT_ID, 'templated' AS SRC, TOPIC AS TRUE_TOPIC, AUDIENCE AS TRUE_AUDIENCE,
  AI_EXTRACT(DESCRIPTION, {'topic':'the main topic of the event, a short phrase', 'audience':'who the event is aimed at (for example C-level executives, founders, investors, practitioners)'}):response AS X,
  AI_CLASSIFY(DESCRIPTION, ['C-level executives','VPs and directors','practitioners','founders','investors']):labels[0]::string AS AUDIENCE_CLASS
FROM EVENTS_SAMPLE
UNION ALL
SELECT EVENT_ID, 'messy', TOPIC, AUDIENCE,
  AI_EXTRACT(DESCRIPTION, {'topic':'the main topic of the event, a short phrase', 'audience':'who the event is aimed at (for example C-level executives, founders, investors, practitioners)'}):response,
  AI_CLASSIFY(DESCRIPTION, ['C-level executives','VPs and directors','practitioners','founders','investors']):labels[0]::string
FROM EVENTS_MESSY;
