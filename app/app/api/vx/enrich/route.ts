import { snowflake } from '@/lib/snowflake';
import { ENRICH_DDL } from '@/lib/vx/ddl.generated';

export const dynamic = 'force-dynamic';

const q = async (sql: string) => (await snowflake.query<Record<string, string>>(sql)).rows;

export async function GET() {
  try {
    const [blurbs, acc, rx, cost, rxT, exOk, exMiss] = await Promise.all([
      q(`SELECT m.DESCRIPTION AS BLURB, e.X:topic::string AS TOPIC, e.AUDIENCE_CLASS AS AUDIENCE, REGEXP_SUBSTR(m.DESCRIPTION,' on (.+), aimed at',1,1,'e',1) AS PATTERN
         FROM EVENTINTEL_DEMO.ENRICHED.EVENTS_MESSY m JOIN EVENTINTEL_DEMO.ENRICHED.EVENTS_ENRICHED e ON e.EVENT_ID=m.EVENT_ID AND e.SRC='messy' ORDER BY m.EVENT_ID LIMIT 6`),
      q(`SELECT SRC, COUNT(*) AS N, ROUND(AVG(IFF(LOWER(X:topic::string) LIKE '%'||LOWER(TRUE_TOPIC)||'%',1,0))*100) AS TOPIC_PCT, ROUND(AVG(IFF(AUDIENCE_CLASS=TRUE_AUDIENCE,1,0))*100) AS AUD_PCT
         FROM EVENTINTEL_DEMO.ENRICHED.EVENTS_ENRICHED GROUP BY 1`),
      q(`SELECT ROUND(AVG(IFF(REGEXP_SUBSTR(DESCRIPTION,' on (.+), aimed at',1,1,'e',1)=TOPIC,1,0))*100) AS PCT FROM EVENTINTEL_DEMO.ENRICHED.EVENTS_MESSY`),
      q(`WITH r AS (SELECT QUERY_ID FROM TABLE(EVENTINTEL_DEMO.INFORMATION_SCHEMA.DYNAMIC_TABLE_REFRESH_HISTORY(NAME=>'EVENTINTEL_DEMO.ENRICHED.EVENTS_ENRICHED'))
                    WHERE STATE='SUCCEEDED' AND REFRESH_ACTION='FULL' ORDER BY DATA_TIMESTAMP DESC LIMIT 1)
         SELECT u.FUNCTION_NAME AS FN, ROUND(SUM(u.CREDITS),5) AS CREDITS FROM SNOWFLAKE.ACCOUNT_USAGE.CORTEX_AI_FUNCTIONS_USAGE_HISTORY u JOIN r USING (QUERY_ID) GROUP BY 1`).catch(() => []),
      q(`SELECT ROUND(AVG(IFF(REGEXP_SUBSTR(DESCRIPTION,' on (.+), aimed at',1,1,'e',1)=TOPIC,1,0))*100) AS PCT FROM EVENTINTEL_DEMO.ENRICHED.EVENTS_SAMPLE`),
      q(`SELECT DESCRIPTION AS BLURB, REGEXP_SUBSTR(DESCRIPTION,' on (.+), aimed at',1,1,'e',1) AS FOUND FROM EVENTINTEL_DEMO.ENRICHED.EVENTS_SAMPLE ORDER BY EVENT_ID LIMIT 1`),
      q(`SELECT DESCRIPTION AS BLURB, REGEXP_SUBSTR(DESCRIPTION,' on (.+), aimed at',1,1,'e',1) AS FOUND, (SELECT COUNT(*) FROM EVENTINTEL_DEMO.ENRICHED.EVENTS_MESSY WHERE CONTAINS(LOWER(DESCRIPTION),'aimed at')) AS WITH_PHRASE FROM EVENTINTEL_DEMO.ENRICHED.EVENTS_MESSY ORDER BY EVENT_ID LIMIT 1`),
    ]);
    const by = Object.fromEntries(acc.map((a) => [a.SRC, a]));
    return Response.json({
      templated: by.templated ?? null,
      messy: by.messy ?? null,
      patternPct: rx[0]?.PCT ?? null,
      patternTemplatedPct: rxT[0]?.PCT ?? null,
      patternWorks: exOk[0] ?? null,
      patternMisses: exMiss[0] ?? null,
      blurbs,
      cost: cost.map((c) => ({ fn: c.FN, credits: Number(c.CREDITS) })),
      ddl: ENRICH_DDL,
    });
  } catch (e) {
    console.error('enrich route failed', e);
    return Response.json({ error: 'Could not read the enrichment tables.' }, { status: 500 });
  }
}
