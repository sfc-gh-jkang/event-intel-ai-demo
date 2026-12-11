import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { matchesKey, numbersIn } from '@/lib/vx/run';
import { ENRICH_DDL } from '@/lib/vx/ddl.generated';
import { DEMO1_GROUPS, MEASURED, PATHS, isPathId } from '@/lib/vx/config';

describe('scoring', () => {
  it('finds a number inside prose with thousands separators', () => {
    expect(numbersIn('Net revenue was $1,958,802.15 for FY2026')).toContain(1958802.15);
  });
  it('matches integers exactly and money within a dollar', () => {
    expect(matchesKey(256, 'We have 256 open tickets')).toBe(true);
    expect(matchesKey(256, '263 open tickets')).toBe(false);
    expect(matchesKey(1958802.15, '$1,958,802')).toBe(true);
  });
});

describe('path validation', () => {
  it('accepts the four real paths', () => {
    for (const p of ['raw', 'governed', 'naive', 'vera']) expect(isPathId(p)).toBe(true);
  });
  it('rejects inherited object keys and junk', () => {
    for (const p of ['__proto__', 'constructor', 'toString', 'hasOwnProperty', '', 'RAW', 'admin', null]) expect(isPathId(p as string | null)).toBe(false);
  });
});

describe('claims and paths', () => {
  it('measured pass rates are internally consistent', () => {
    for (const m of MEASURED) for (const r of [m.raw, m.governed]) expect(r[0]).toBeLessThanOrEqual(r[1]);
  });
  it('the raw path uses a different MCP server and tool from the governed agent', () => {
    expect(PATHS.raw.server).not.toBe(PATHS.governed.server);
    expect(PATHS.raw.tool).not.toBe(PATHS.governed.tool);
  });
  it('panes that can be shown side by side use different warehouses, so generated SQL is attributable', () => {
    expect(PATHS.naive.warehouse).not.toBe(PATHS.governed.warehouse);
    expect(PATHS.vera.warehouse).not.toBe(PATHS.governed.warehouse);
  });
  it('the shown pipeline SQL matches sql/06_enrichment.sql', () => {
    const f = join(process.cwd(), '..', 'sql', '06_enrichment.sql');
    if (!existsSync(f)) return;
    const sql = readFileSync(f, 'utf8');
    const body = sql.slice(sql.indexOf('CREATE OR REPLACE DYNAMIC TABLE')).split('UNION ALL')[0].trim();
    expect(ENRICH_DDL).toBe(body);
  });
});

describe('group notes match the measurements', () => {
  it('"where raw goes wrong" count is the sum of its questions', () => {
    const g = DEMO1_GROUPS[0];
    const rows = MEASURED.filter((m) => g.qids.includes(m.qid));
    const hits = rows.reduce((a, m) => a + m.raw[0], 0);
    const total = rows.reduce((a, m) => a + m.raw[1], 0);
    expect(g.note).toContain(`${hits} of ${total} runs`);
  });
  it('every governed cell is out of the same n as raw', () => {
    for (const m of MEASURED) expect(m.governed[1]).toBe(m.raw[1]);
  });
});

describe('agent SQL lookup', () => {
  it('never reports its own history query as SQL the agent wrote', () => {
    const src = readFileSync(join(__dirname, '..', 'lib', 'vx', 'run.ts'), 'utf8');
    expect(src).toMatch(/NOT QUERY_TEXT ILIKE '%QUERY_HISTORY_BY_WAREHOUSE%'/);
  });
});
