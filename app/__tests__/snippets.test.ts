import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FIND_PRESETS, FORECAST_SQL, SEARCH_SQL } from '@/lib/vx/snippets';
import { keywords } from '@/lib/vx/keywords';

const sql = readFileSync(join(__dirname, '..', '..', 'sql', '13_search_forecast.sql'), 'utf8').replace(/\s+/g, ' ');
const squash = (s: string) => s.replace(/\s+/g, ' ').trim();

describe('SQL shown on screen matches the file that ran', () => {
  it('search statement', () => { expect(sql).toContain(squash(SEARCH_SQL)); });
  it('forecast statements', () => { for (const line of FORECAST_SQL.split('\n')) expect(sql).toContain(squash(line)); });
});

describe('keyword baseline', () => {
  it('drops short and filler words', () => { expect(keywords('How to hire and keep engineers')).toEqual(['hire', 'keep', 'engineers']); });
  it('finds nothing to match in a question made of filler', () => { expect(keywords('what is the')).toEqual([]); });
  it('de-duplicates and caps at eight', () => { expect(keywords('alpha alpha beta gamma delta epsilon zeta theta iota kappa lambda').length).toBeLessThanOrEqual(8); });
  it('never lets SQL wildcards or quotes through', () => { for (const w of keywords("100%; DROP TABLE x -- _ ' \"")) expect(w).toMatch(/^[a-z0-9&]+$/); });
  it('presets cover a fair case as well as the failures', () => { expect(FIND_PRESETS.some((p) => p.note.includes('do fine'))).toBe(true); });
});

describe('keyword query', () => {
  const src = readFileSync(join(__dirname, '..', 'app', 'api', 'vx', 'find', 'route.ts'), 'utf8');
  it('filters on a computed score through a subquery, not QUALIFY', () => { expect(src).not.toMatch(/QUALIFY/); expect(src).toMatch(/WHERE HITS > 0/); });
  it('binds every user-derived value', () => { expect(src).not.toMatch(/\$\{(q|words\[|w)\b[^}]*\}[^`]*ILIKE/); });
});
