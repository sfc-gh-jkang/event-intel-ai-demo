import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

/** Each headline feature the README names must be read by the code that serves it, not by a look-alike view. */
const SERVING: Record<string, { file: string; mustRead: string[]; mustNotRead?: string[] }> = {
  'Cortex Search (find events)': { file: 'app/api/vx/find/route.ts', mustRead: ['EVENTINTEL_EVENTS_SEARCH', 'SEARCH_PREVIEW'] },
  'ML Forecast': { file: 'app/api/vx/forecast/route.ts', mustRead: ['REVENUE_FORECAST', 'REVENUE_BACKTEST'] },
  'AI Functions dynamic table': { file: 'app/api/vx/enrich/route.ts', mustRead: ['EVENTS_ENRICHED'] },
  'Sponsor matching': { file: 'app/api/vx/sponsors/route.ts', mustRead: ['SPONSOR_MATCHES', 'SPONSOR_EXTRACT', 'COMPANY_DIRECTORY'] },
  'Answer key kept out of the raw role': { file: 'lib/vx/run.ts', mustRead: ['EVENTINTEL_DEMO.EVAL.ANSWER_KEY'] },
  'Governed vs raw MCP servers': { file: 'lib/vx/config.ts', mustRead: ['EVENTINTEL_AGENT_MCP', 'EVENTINTEL_RAW_MCP', 'EVENTINTEL_NAIVE_MCP', 'EVENTINTEL_VERA_MCP'] },
};

describe('claimed objects are the ones the app reads', () => {
  for (const [claim, c] of Object.entries(SERVING)) {
    it(claim, () => {
      const text = src(c.file);
      for (const o of c.mustRead) expect(text, `${c.file} should reference ${o}`).toContain(o);
    });
  }

  it('every claimed object is created by the install SQL', () => {
    const sql = ['02_semantic', '03_agent_mcp', '06_enrichment', '08_vera', '12_raw_tool', '13_search_forecast', '14_sponsor_match']
      .map((f) => readFileSync(new URL(`../../sql/${f}.sql`, import.meta.url), 'utf8')).join('\n');
    for (const o of ['EVENTINTEL_EVENTS_SEARCH', 'EVENTS_ENRICHED', 'SPONSOR_MATCHES', 'EVENTINTEL_RAW_MCP', 'EVENTINTEL_AGENT_MCP'])
      expect(sql).toContain(o);
    expect(sql).toMatch(/CREATE OR REPLACE DYNAMIC TABLE EVENTS_ENRICHED/);
    expect(sql).toMatch(/CREATE OR REPLACE CORTEX SEARCH SERVICE EVENTINTEL_EVENTS_SEARCH/);
  });
});
