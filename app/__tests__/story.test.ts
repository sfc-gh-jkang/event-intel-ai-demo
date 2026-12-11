import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ACTS, STORY, TAB_IDS } from '@/lib/vx/story';
import { CUT_ORDER, NOTES } from '@/lib/vx/notes';

describe('story', () => {
  it('lists each tab once, with a valid act', () => {
    expect(new Set(TAB_IDS).size).toBe(STORY.length);
    for (const s of STORY) expect(ACTS[s.act]).toBeDefined();
  });
  it('acts run in order with no gaps', () => {
    const acts = STORY.map((s) => s.act);
    expect([...acts].sort()).toEqual(acts);
    expect(new Set(acts).size).toBe(ACTS.length);
  });
  it('every step but the last hands off to the next one', () => {
    STORY.forEach((s, i) => (i < STORY.length - 1 ? expect(s.bridge.length).toBeGreaterThan(20) : expect(s.bridge).toBe('')));
  });
  it('handoff lines promise only what the next step is', () => {
    const next = (id: string) => STORY[TAB_IDS.indexOf(id) + 1].name;
    expect(STORY[0].bridge).toMatch(/two right answers/);
    expect(next('1')).toBe('One term, two meanings');
    expect(STORY[3].bridge).toMatch(/real company/);
    expect(next('3')).toBe('Match sponsors to companies');
  });
  it('presenter notes follow the same order', () => { expect(NOTES.map((n) => n.id)).toEqual(TAB_IDS); });
  it('the cut list only drops later steps, never the first', () => {
    for (const id of CUT_ORDER) expect(TAB_IDS.indexOf(id)).toBeGreaterThan(0);
  });
  it('the presenter guide names every tab', () => {
    const guide = readFileSync(join(__dirname, '..', '..', 'docs', 'PRESENTER_GUIDE.md'), 'utf8');
    for (const s of STORY) expect(guide).toContain(s.name);
  });
});

describe('loading', () => {
  const shell = readFileSync(join(__dirname, '..', 'components', 'vx', 'shell.tsx'), 'utf8');
  it('only the question steps wait for the question list', () => {
    expect(shell).toMatch(/NEEDS_CONFIG = new Set\(\['1', '4', '5'\]\)/);
    for (const id of ['3', '8', '6', '7']) expect(shell).not.toMatch(new RegExp(`NEEDS_CONFIG = new Set\\([^)]*'${id}'`));
  });
  it('each step that renders Compare is one that needs it', () => {
    for (const id of ['1', '4', '5']) expect(shell).toContain(`tab === '${id}' && cfg`);
  });
});
