const STOP = new Set(['this', 'that', 'with', 'from', 'where', 'what', 'have', 'about', 'into', 'events', 'event', 'for', 'the', 'and', 'who', 'are', 'can', 'how', 'our']);
/** Words of four or more letters, the way a plain keyword box would split a query. */
export function keywords(q: string): string[] {
  return [...new Set(q.toLowerCase().split(/[^a-z0-9&]+/).filter((w) => w.length >= 4 && !STOP.has(w)))].slice(0, 8);
}

