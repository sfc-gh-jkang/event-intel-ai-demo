import { snowflake } from '@/lib/snowflake';

export const dynamic = 'force-dynamic';

const q = async (sql: string) => (await snowflake.query<Record<string, string>>(sql)).rows;

export async function GET() {
  try {
    const [history, backtest, forward] = await Promise.all([
      q(`SELECT TO_VARCHAR(MONTH::DATE) AS M, NET_REVENUE AS V FROM EVENTINTEL_DEMO.ANALYTICS.REVENUE_MONTHLY_V ORDER BY MONTH`),
      q(`SELECT TO_VARCHAR(MONTH) AS M, FORECAST AS F, LOWER_BOUND AS LO, UPPER_BOUND AS HI FROM EVENTINTEL_DEMO.ANALYTICS.REVENUE_BACKTEST ORDER BY MONTH`),
      q(`SELECT TO_VARCHAR(MONTH) AS M, FORECAST AS F, LOWER_BOUND AS LO, UPPER_BOUND AS HI FROM EVENTINTEL_DEMO.ANALYTICS.REVENUE_FORECAST ORDER BY MONTH`),
    ]);
    const actual = Object.fromEntries(history.map((h) => [h.M, Number(h.V)]));
    const num = (r: Record<string, string>) => ({ month: r.M, forecast: Number(r.F), low: Number(r.LO), high: Number(r.HI) });
    const rows = backtest.map(num).map((b) => {
      const a = actual[b.month];
      return { ...b, actual: a ?? null, inside: a != null && a >= b.low && a <= b.high, errPct: a ? Math.abs(a - b.forecast) / a * 100 : null };
    });
    return Response.json({
      history: history.map((h) => ({ month: h.M, value: Number(h.V) })),
      backtest: rows,
      forward: forward.map(num),
      trainedThrough: backtest.length ? history.filter((h) => h.M < backtest[0].M).at(-1)?.M ?? null : null,
    });
  } catch (e) {
    console.error('forecast route failed', e);
    return Response.json({ error: 'Could not read the forecast tables. Check that the app role can select from EVENTINTEL_DEMO.ANALYTICS.REVENUE_BACKTEST.' }, { status: 500 });
  }
}
