let active = 0;
/** A tally on both panes runs 8 at once, so leave room for a second visitor. */
const MAX_ACTIVE = 16;
export async function withSlot<T>(fn: () => Promise<T>): Promise<T> {
  if (active >= MAX_ACTIVE) throw new Error('Busy: too many questions running. Try again in a moment.');
  active++;
  try { return await fn(); } finally { active--; }
}
export function cleanQuestion(q: string | null): string | null {
  const s = (q ?? '').trim();
  return s.length >= 3 && s.length <= 400 ? s : null;
}
