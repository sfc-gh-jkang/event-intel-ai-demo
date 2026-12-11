import { beforeEach, describe, expect, it, vi } from 'vitest';

const query = vi.fn();
vi.mock('@/lib/snowflake', () => ({ snowflake: { query: (...a: unknown[]) => query(...a), fetch: vi.fn() } }));

import { answerKey, resetAnswerKeyCache } from '@/lib/vx/run';

const ROWS = { rows: [{ QID: 'Q01', QUESTION: 'q', EXPECTED: '12.5' }] };

describe('answerKey cache', () => {
  beforeEach(() => { query.mockReset(); resetAnswerKeyCache(); vi.useRealTimers(); });

  it('reads once and reuses the result', async () => {
    query.mockResolvedValue(ROWS);
    expect(await answerKey()).toEqual([{ qid: 'Q01', question: 'q', expected: 12.5 }]);
    await answerKey();
    expect(query).toHaveBeenCalledTimes(1);
  });

  it('shares one query between concurrent callers', async () => {
    query.mockResolvedValue(ROWS);
    await Promise.all([answerKey(), answerKey(), answerKey()]);
    expect(query).toHaveBeenCalledTimes(1);
  });

  it('never caches a failure', async () => {
    query.mockRejectedValueOnce(new Error('boom')).mockResolvedValueOnce(ROWS);
    await expect(answerKey()).rejects.toThrow('boom');
    expect((await answerKey())[0].qid).toBe('Q01');
    expect(query).toHaveBeenCalledTimes(2);
  });

  it('refreshes after ten minutes', async () => {
    vi.useFakeTimers();
    query.mockResolvedValue(ROWS);
    await answerKey();
    vi.advanceTimersByTime(9 * 60 * 1000);
    await answerKey();
    expect(query).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(2 * 60 * 1000);
    await answerKey();
    expect(query).toHaveBeenCalledTimes(2);
  });
});
