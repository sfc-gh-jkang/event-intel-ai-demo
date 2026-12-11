'use client';

import { getJson } from '@/lib/vx/api';
import { useEffect, useRef, useState } from 'react';
import { FIND_PRESETS, SEARCH_SQL } from '@/lib/vx/snippets';

type Hit = { name: string; category: string; city: string; country: string; start: string };
type Result = { query: string; words: string[]; semantic: Hit[]; keyword: Hit[] };

function Column({ title, sub, hits, empty, loading }: { title: string; sub: string; hits: Hit[] | null; empty: string; loading: boolean }) {
  return (
    <section aria-label={title} className="min-w-0 border border-border bg-card">
      <header className="border-b border-border px-5 py-4">
        <h2 className="display text-xl leading-tight">{title}</h2>
        <p className="mt-0.5 text-sm text-muted-foreground">{sub}</p>
      </header>
      <div className="min-h-[28rem] px-5 py-4" aria-live="polite">
        {loading && <p className="flex items-center gap-2 text-muted-foreground"><span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-border border-t-primary" aria-hidden />Searching.</p>}
        {!loading && hits === null && <p className="text-muted-foreground">Pick a question or type your own, then press Search.</p>}
        {!loading && hits && hits.length === 0 && <p className="border border-dashed border-destructive/60 p-4 text-destructive">{empty}</p>}
        {!loading && hits && hits.length > 0 && (
          <ol className="animate-rise space-y-3">
            {hits.map((h, i) => (
              <li key={`${h.name}-${i}`} className="border-b border-border pb-3 last:border-0 last:pb-0">
                <div className="font-medium break-words">{h.name}</div>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                  <span className="border border-border px-2 py-0.5 font-mono text-xs uppercase tracking-wider text-foreground">{h.category}</span>
                  <span>{h.city}, {h.country}</span>
                  <span className="tabular-nums">{h.start}</span>
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}

export function Find() {
  const [text, setText] = useState(FIND_PRESETS[0].q);
  const [preset, setPreset] = useState<number | null>(0);
  const [res, setRes] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);

  const search = async (q: string) => {
    const clean = q.trim();
    if (clean.length < 3 || busy) return;
    abort.current?.abort();
    const ctl = new AbortController();
    abort.current = ctl;
    setBusy(true); setErr(null); setRes(null);
    try {
      setRes(await getJson<Result>(`/api/vx/find?${new URLSearchParams({ q: clean, status: 'UPCOMING' })}`, 'the search results', { signal: ctl.signal }));
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setErr((e as Error).message);
    } finally {
      if (abort.current === ctl) setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[19rem_minmax(0,1fr)]">
        <aside aria-label="Questions" className="min-w-0">
          <h2 className="mb-3 font-mono text-xs uppercase tracking-[0.14em] text-muted-foreground">Try a question</h2>
          <ul className="space-y-1.5">
            {FIND_PRESETS.map((p, i) => (
              <li key={p.q}>
                <button type="button" aria-pressed={preset === i} disabled={busy} onClick={() => { setText(p.q); setPreset(i); void search(p.q); }}
                  className={`w-full border px-3 py-2 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60 ${preset === i ? 'border-primary bg-secondary' : 'border-border bg-card hover:bg-accent'}`}>
                  <span className="block">{p.q}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">{p.note}</span>
                </button>
              </li>
            ))}
          </ul>
        </aside>
        <div className="min-w-0">
          <form onSubmit={(e) => { e.preventDefault(); setPreset(null); void search(text); }} className="flex flex-wrap items-end gap-3 border border-border bg-card px-5 py-4">
            <div className="min-w-0 flex-1">
              <label htmlFor="find-q" className="font-mono text-xs uppercase tracking-[0.14em] text-muted-foreground">Describe the event you want</label>
              <input id="find-q" value={text} maxLength={400} disabled={busy} onChange={(e) => { setText(e.target.value); setPreset(null); }}
                className="mt-1 w-full border border-input bg-background px-3 py-2.5 text-base focus-visible:outline-2 focus-visible:outline-ring" />
            </div>
            <button type="submit" disabled={busy || text.trim().length < 3} className="bg-primary px-5 py-2.5 font-medium text-primary-foreground hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50">Search</button>
          </form>
          <p className="mt-2 text-sm text-muted-foreground">Upcoming events only. The filter is applied by Snowflake, together with the search.</p>
          {err && <p role="alert" className="mt-3 border border-destructive p-3 text-destructive">{err}</p>}
          <div className="mt-4 grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(100%,22rem),1fr))]">
            <Column title="Keyword search" sub={res ? (res.words.length ? `Events containing any of: ${res.words.join(', ')}` : 'No searchable words in that question') : 'What a plain text box does'} hits={res ? res.keyword : null} loading={busy}
              empty={res?.words.length ? `No upcoming event description contains ${res.words.join(', ')}.` : 'There is nothing to match on.'} />
            <Column title="Search by meaning" sub="Cortex Search, same events" hits={res ? res.semantic : null} loading={busy} empty="No upcoming events matched." />
          </div>
        </div>
      </div>
      <section aria-label="How it is built">
        <h2 className="display mb-2 text-xl">How it is built: one statement, no search servers</h2>
        <pre className="sql overflow-x-auto border border-border bg-muted p-4">{SEARCH_SQL}</pre>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">The service keeps its own index of the 900 event descriptions and refreshes it from the events view. The keyword column is a plain case-insensitive match on each word of four or more letters, ranked by how many words an event contains. It is a deliberately simple baseline, not a tuned search engine.</p>
      </section>
    </div>
  );
}
