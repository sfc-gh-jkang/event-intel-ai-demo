import { snowflake } from '@/lib/snowflake';
import { cleanQuestion } from '@/lib/vx/limits';
import { keywords } from '@/lib/vx/keywords';

export const dynamic = 'force-dynamic';

const FILTERS = new Set(['UPCOMING', 'PAST']);

type Hit = { name: string; category: string; city: string; country: string; start: string };

export async function GET(request: Request) {
  const url = new URL(request.url);
  const q = cleanQuestion(url.searchParams.get('q'));
  const status = (url.searchParams.get('status') ?? 'UPCOMING').toUpperCase();
  if (!q || !FILTERS.has(status)) return Response.json({ error: 'q (3 to 400 characters) and status (UPCOMING or PAST) are required' }, { status: 400 });
  const words = keywords(q);
  try {
    const spec = JSON.stringify({ query: q, columns: ['EVENT_NAME', 'CATEGORY', 'CITY', 'COUNTRY', 'START_DATE'], filter: { '@eq': { STATUS: status } }, limit: 5 });
    const [sem, kw] = await Promise.all([
      snowflake.query<{ R: string }>(`SELECT SNOWFLAKE.CORTEX.SEARCH_PREVIEW('EVENTINTEL_DEMO.ANALYTICS.EVENTINTEL_EVENTS_SEARCH', ?) AS R`, { binds: [spec] }),
      words.length === 0
        ? Promise.resolve({ rows: [] as Record<string, string>[] })
        : snowflake.query<Record<string, string>>(
            `SELECT * FROM (
               SELECT EVENT_ID, EVENT_NAME, CATEGORY, CITY, COUNTRY, TO_VARCHAR(START_DATE) AS START_DATE, ${words.map(() => `IFF(DESCRIPTION ILIKE ? OR EVENT_NAME ILIKE ?, 1, 0)`).join(' + ')} AS HITS
               FROM EVENTINTEL_DEMO.ANALYTICS.EVENTS_V WHERE STATUS = ?) WHERE HITS > 0 ORDER BY HITS DESC, EVENT_ID LIMIT 5`,
            { binds: [...words.flatMap((w) => [`%${w}%`, `%${w}%`]), status] },
          ),
    ]);
    const parsed = JSON.parse(sem.rows[0]?.R ?? '{"results":[]}') as { results: Record<string, string>[] };
    const toHit = (r: Record<string, string>): Hit => ({ name: r.EVENT_NAME, category: r.CATEGORY, city: r.CITY, country: r.COUNTRY, start: String(r.START_DATE).slice(0, 10) });
    return Response.json({ query: q, status, words, semantic: parsed.results.map(toHit), keyword: kw.rows.map(toHit) });
  } catch (e) {
    console.error('find route failed', e);
    return Response.json({ error: 'Search failed. Check that the app role can use EVENTINTEL_EVENTS_SEARCH.' }, { status: 500 });
  }
}
