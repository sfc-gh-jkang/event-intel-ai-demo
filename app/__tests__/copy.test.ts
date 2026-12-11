import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const src = (f: string) => readFileSync(join(process.cwd(), f), 'utf8');

describe('user-facing copy', () => {
  it('does not point at a left column that does not exist on small screens', () => {
    expect(src('components/vx/pane.tsx')).not.toMatch(/on the left/i);
  });
  it('the enrichment view has an explicit empty state instead of dashes and percent signs', () => {
    expect(src('components/vx/enrich.tsx')).toMatch(/has no rows yet/);
  });
});

describe('customer-facing wording', () => {
  const read = (f: string) => readFileSync(join(__dirname, '..', f), 'utf8');
  const screens = ['components/vx/shell.tsx', 'components/vx/compare.tsx', 'components/vx/pane.tsx', 'components/vx/ticks.tsx', 'components/vx/find.tsx', 'components/vx/forecast.tsx', 'components/vx/sponsors.tsx', 'components/vx/enrich.tsx', 'lib/vx/config.ts', 'lib/vx/story.ts', 'lib/vx/glossary.ts'].map(read).join('\n').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  it('uses plain terms, not internal jargon', () => {
    for (const w of ['Slips', 'Each tick', 'Matches key', 'Mismatch ·', 'steward-approved', 'answer key the model cannot read', 'matched the key', 'matched the answer key']) expect(screens).not.toContain(w);
  });
  it('does not link the presenter page from the demo', () => {
    expect(screens).not.toContain('/presenter');
  });
  it('numbers the tabs by position', () => {
    expect(read('components/vx/shell.tsx')).not.toMatch(/no: 'No\. \d'/);
  });
});

describe('own-question guard', () => {
  const src = readFileSync(join(__dirname, '..', 'components', 'vx', 'compare.tsx'), 'utf8');
  it('blocks questions under three characters before sending', () => {
    expect(src).toContain('tooShort');
    expect(src).toContain('Write at least 3 characters.');
  });
});

describe('glossary', () => {
  it('defines every term the captions rely on', async () => {
    const { GLOSSARY } = await import('@/lib/vx/glossary');
    const names = GLOSSARY.map((g) => g.term);
    for (const t of ['MCP server', 'Semantic view', 'Cortex Agent', 'VERA', 'AI Functions', 'Backtest', '90% range']) expect(names).toContain(t);
    for (const g of GLOSSARY) { expect(g.meaning.length).toBeGreaterThan(30); expect(g.meaning.length).toBeLessThan(260); }
  });
});

describe('type size', () => {
  it('uses nothing smaller than 12px for text', () => {
    const files = ['components/vx/shell.tsx', 'components/vx/compare.tsx', 'components/vx/pane.tsx', 'components/vx/find.tsx', 'components/vx/forecast.tsx', 'components/vx/sponsors.tsx', 'components/vx/enrich.tsx', 'app/globals.css'];
    for (const f of files) expect(readFileSync(join(__dirname, '..', f), 'utf8')).not.toMatch(/text-\[(?:9|10|11)px\]|font-size:\s*(?:9|10|11)px/);
  });
});
