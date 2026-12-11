import { describe, expect, it } from 'vitest';
import { DEMO4, DEMO5_MEASURED, LATENCY, MEASURED } from '@/lib/vx/config';
import { CHECKLIST, NOTES } from '@/lib/vx/notes';

const text = (id: string) => { const n = NOTES.find((x) => x.id === id)!; return [...n.run, ...n.say, ...n.avoid].join(' '); };

describe('presenter notes', () => {
  it('cover every tab', () => {
    expect(NOTES.map((n) => n.id)).toEqual(['1', '4', '5', '3', '8', '6', '7']);
    for (const n of NOTES) { expect(n.run.length).toBeGreaterThan(0); expect(n.say.length).toBeGreaterThan(0); expect(n.avoid.length).toBeGreaterThan(0); }
  });
  it('quote the measured figures from the config', () => {
    const q10 = MEASURED.find((m) => m.qid === 'Q10')!;
    expect(text('1')).toContain(`${q10.raw[0]}/${q10.raw[1]} on open tickets`);
    expect(text('4')).toContain(`${DEMO4.measured.naive[0]}/${DEMO4.measured.naive[1]}`);
    expect(text('4')).toContain(`${DEMO4.measured.instructed[0]}/${DEMO4.measured.instructed[1]}`);
    expect(text('5')).toContain(`${DEMO5_MEASURED.vera[0]}/${DEMO5_MEASURED.vera[1]}`);
  });
  it('quote the latency from the config', () => {
    expect(text('1')).toContain(`${LATENCY.raw.secs} seconds and ${LATENCY.raw.calls} queries`);
    expect(LATENCY.raw.secs).toBeGreaterThan(LATENCY.governed.secs);
  });
  it('keep the honesty guards', () => {
    expect(text('4')).toMatch(/not a governed definitions layer/);
    expect(text('1')).toMatch(/not say raw "always fails"/);
    expect(CHECKLIST.join(' ')).toMatch(/not the shared one/);
  });
  it('never invent traps the generator does not plant', () => {
    expect(text('1')).not.toMatch(/column called segment/);
  });
});

describe('fallbacks and objections', () => {
  it('every fallback and objection has an answer and a source', async () => {
    const { FALLBACKS, OBJECTIONS } = await import('@/lib/vx/notes');
    expect(FALLBACKS.length).toBeGreaterThanOrEqual(5);
    for (const f of FALLBACKS) { expect(f.when.length).toBeGreaterThan(10); expect(f.do.length).toBeGreaterThan(30); }
    for (const o of OBJECTIONS) { expect(o.answer.length).toBeGreaterThan(40); expect(o.source.length).toBeGreaterThan(5); }
  });
  it('quotes the trap-question totals from the measured data', async () => {
    const { OBJECTIONS } = await import('@/lib/vx/notes');
    const { MEASURED, DEMO1_GROUPS } = await import('@/lib/vx/config');
    const rows = MEASURED.filter((m) => DEMO1_GROUPS[0].qids.includes(m.qid));
    const raw = rows.reduce((a, m) => a + m.raw[0], 0); const n = rows.reduce((a, m) => a + m.raw[1], 0);
    expect(OBJECTIONS[0].answer).toContain(`raw ${raw} of ${n} against the agent ${n} of ${n}`);
  });
  it('does not claim anything about untested topics', async () => {
    const { OBJECTIONS } = await import('@/lib/vx/notes');
    const text = OBJECTIONS.map((o) => o.answer).join(' ');
    expect(text).not.toMatch(/guarantee|always accurate|never wrong/i);
    expect(OBJECTIONS.find((o) => o.ask.includes('better prompt'))!.answer).toContain('We did not test that');
  });
});
