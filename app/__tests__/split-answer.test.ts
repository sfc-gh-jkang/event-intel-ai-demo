import { describe, expect, it } from 'vitest';
import { splitAnswer } from '@/components/vx/use-run';

const hero = (t: string) => splitAnswer(t).hero;

describe('splitAnswer', () => {
  it('takes a leading bold figure phrase', () => {
    expect(hero('**1 business day** — Billing tickets get priority')).toBe('1 business day');
    expect(hero('**256 open support tickets.**  Billing tickets...')).toBe('256 open support tickets');
    expect(hero('**43 upcoming AI & Data events** (status = UPCOMING)')).toBe('43 upcoming AI & Data events');
    expect(hero('**$1,958,802.15** is FY2026 net revenue')).toBe('$1,958,802.15');
  });
  it('takes a leading plain number', () => {
    expect(hero('256')).toBe('256');
    expect(hero('$673,182.84 — fiscal Q3')).toBe('$673,182.84');
    expect(hero('306 (Finance definition) / 184 (Sales definition)')).toBe('306');
    expect(hero('390 customers. Test accounts excluded.')).toBe('390 customers');
  });
  it('does not invent a hero from prose', () => {
    expect(hero('No specific number available — this is a policy question.')).toBeNull();
    expect(hero('I counted 256 tickets')).toBeNull();
    expect(hero('About 256 tickets (as of today).')).toBeNull();
    expect(hero('No answer after 15 queries (step limit reached).')).toBeNull();
    expect(hero('')).toBeNull();
  });
  it('keeps the rest of the sentence without the hero', () => {
    expect(splitAnswer('**1 business day** — Billing tickets get priority').rest).toBe('Billing tickets get priority');
    expect(splitAnswer('256').rest).toBe('');
  });
  it('never returns a very long hero', () => {
    expect(hero('**' + '9 '.repeat(40) + '** x')).toBeNull();
  });
});
