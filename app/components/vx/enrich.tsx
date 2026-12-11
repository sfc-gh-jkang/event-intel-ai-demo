'use client';

import { getJson } from '@/lib/vx/api';
import { StepSkeleton } from './skeleton';
import { useEffect, useState } from 'react';

type Data = {
  templated: { N: string; TOPIC_PCT: string; AUD_PCT: string } | null;
  messy: { N: string; TOPIC_PCT: string; AUD_PCT: string } | null;
  patternPct: string | null;
  patternTemplatedPct: string | null;
  patternWorks: { BLURB: string; FOUND: string | null } | null;
  patternMisses: { BLURB: string; FOUND: string | null; WITH_PHRASE: string } | null;
  blurbs: { BLURB: string; TOPIC: string; AUDIENCE: string; PATTERN: string | null }[];
  cost: { fn: string; credits: number }[];
  ddl: string;
};

function Big({ v, label, tone }: { v: string; label: string; tone?: 'bad' }) {
  return (
    <div className="min-w-0 border border-border bg-card px-5 py-5">
      <div className={`display text-5xl sm:text-6xl ${tone === 'bad' ? 'text-destructive' : ''}`}>{v}</div>
      <p className="mt-2 text-sm text-muted-foreground">{label}</p>
    </div>
  );
}

export function Enrich() {
  const [d, setD] = useState<Data | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    getJson<Data>('/api/vx/enrich', 'the AI Functions results').then(setD).catch((e: Error) => setErr(e.message));
  }, []);
  if (err) return <p role="alert" className="text-destructive">{err}</p>;
  if (!d) return <StepSkeleton what="the AI Functions results" cards={4} blocks={4} />;
  const hasData = Boolean(d.templated && d.messy);
  const total = d.cost.reduce((a, c) => a + c.credits, 0);
  const n = Number(d.templated?.N ?? 0) + Number(d.messy?.N ?? 0);
  if (!hasData) return <p role="status" className="border border-border bg-card p-6 text-lg">The enrichment table has no rows yet. Refresh <code className="font-mono text-base">EVENTINTEL_DEMO.ENRICHED.EVENTS_ENRICHED</code> and reload this page.</p>;
  return (
    <div className="space-y-8">
      <p className="display max-w-3xl text-2xl leading-snug">Free-text event blurbs become columns with plain SQL. The same pipeline reads templated text and messy marketing copy.</p>

      <section aria-label="Accuracy" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Big v={`${d.templated?.TOPIC_PCT ?? '–'}%`} label={`topic found, templated text (${d.templated?.N ?? 0} events)`} />
        <Big v={`${d.messy?.TOPIC_PCT ?? '–'}%`} label={`topic found, messy text (${d.messy?.N ?? 0} events)`} />
        <Big v={`${d.messy?.AUD_PCT ?? '–'}%`} label="audience classified, messy text" />
        <Big v={`${d.patternPct ?? '–'}%`} tone="bad" label="topic found by a fixed pattern on the same messy text. See how the pattern works, below." />
      </section>
      <p className="-mt-4 max-w-3xl text-sm text-muted-foreground">Checked against the facts the generator planted, so the answer is known. Topic match is a lenient substring test. Messy copy was written once by a smaller model and frozen.</p>

      <section aria-label="The fixed pattern" className="border border-border bg-card px-5 py-5">
        <h2 className="display text-xl">What the fixed pattern is, and why it scores {d.patternPct ?? '–'}%</h2>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">Before AI Functions, you would write a rule that cuts the topic out of the sentence. This is a regular expression that takes the words between “ on ” and “, aimed at”. It is the baseline the AI result is compared with.</p>
        <pre className="sql mt-3 overflow-x-auto border border-border bg-muted p-3">{"REGEXP_SUBSTR(DESCRIPTION, ' on (.+), aimed at', 1, 1, 'e', 1)"}</pre>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="min-w-0 border border-border p-4">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-success">Original wording: {d.patternTemplatedPct ?? '–'}% found</p>
            {d.patternWorks && <p className="mt-2 break-words text-sm">{d.patternWorks.BLURB}</p>}
            {d.patternWorks && <p className="mt-2 text-sm">The pattern returns: <b>{d.patternWorks.FOUND ?? 'nothing'}</b></p>}
          </div>
          <div className="min-w-0 border border-destructive/60 p-4">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-destructive">Rewritten marketing copy: {d.patternPct ?? '–'}% found</p>
            {d.patternMisses && <p className="mt-2 break-words text-sm">{d.patternMisses.BLURB.replace(/\*\*/g, '')}</p>}
            {d.patternMisses && <p className="mt-2 text-sm">The pattern returns: <b className="text-destructive">{d.patternMisses.FOUND ?? 'nothing'}</b></p>}
          </div>
        </div>
        <p className="mt-4 max-w-3xl text-sm text-muted-foreground">The pattern is not broken. It needs the exact phrase “, aimed at”, and {d.patternMisses ? `${d.patternMisses.WITH_PHRASE} of the ${d.messy?.N ?? 60}` : 'none of the'} rewritten blurbs contain it. Any change of wording defeats it, and real event pages change wording constantly. The AI functions read the meaning, so they do not depend on the phrasing. The rewritten copy was produced on purpose to avoid that phrase, so a 0% here shows how brittle a fixed rule is. It is not a claim that a pattern could never be fixed for one more wording.</p>
      </section>

      <section aria-label="Cost" className="border border-border bg-card px-5 py-5">
        <h2 className="display text-xl">What the last refresh cost</h2>
        {total > 0 ? (
          <div className="mt-3 grid gap-4 sm:grid-cols-3">
            <div><div className="display text-4xl">{total.toFixed(3)}</div><p className="text-sm text-muted-foreground">credits, last full refresh of {n} events</p></div>
            <div><div className="display text-4xl">{((total / n) * 1000).toFixed(2)}</div><p className="text-sm text-muted-foreground">credits per 1,000 events at this volume</p></div>
            <p className="text-sm text-muted-foreground">Attributed by query id from the account usage view for AI Functions: {d.cost.map((c) => `${c.fn} ${c.credits.toFixed(3)}`).join(', ')}. Short text, demo account. Extrapolated from {n} events: measure your own text length before quoting a price.</p>
          </div>
        ) : <p className="mt-2 text-sm text-muted-foreground">Usage data for the latest refresh is not available yet (the account usage view lags by a few hours).</p>}
      </section>

      <section aria-label="Pipeline">
        <h2 className="display mb-2 text-xl">The pipeline: SQL, no model to host</h2>
        <pre className="sql overflow-x-auto border border-border bg-muted p-4">{d.ddl}</pre>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">Shown: the branch for templated text. A second branch, joined by UNION ALL, runs the same two functions over the messy copy. Full refresh, because AI Functions are not computed incrementally.</p>
      </section>

      <section aria-label="Samples">
        <h2 className="display mb-2 text-xl">What it produced from messy copy</h2>
        <div className="overflow-x-auto border border-border bg-card">
          <table className="w-full min-w-[40rem] text-sm">
            <thead><tr className="border-b border-border text-left font-mono text-xs uppercase tracking-wider text-muted-foreground"><th className="p-3">Event blurb</th><th className="p-3">Topic</th><th className="p-3">Audience</th><th className="p-3">Fixed pattern</th></tr></thead>
            <tbody>
              {d.blurbs.map((b, i) => (
                <tr key={i} className="border-b border-border last:border-0 align-top">
                  <td className="max-w-xl p-3 break-words">{b.BLURB.replace(/\*\*/g, '')}</td>
                  <td className="p-3">{b.TOPIC}</td>
                  <td className="p-3">{b.AUDIENCE}</td>
                  <td className={`p-3 ${b.PATTERN ? '' : 'text-destructive'}`}>{b.PATTERN ?? 'no match'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
