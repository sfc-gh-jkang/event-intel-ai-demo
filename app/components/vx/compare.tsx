'use client';

import { getJson } from '@/lib/vx/api';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Pane } from './pane';
import { Ticks } from './ticks';
import { useRun } from './use-run';

export type Slip = { q: string; qid?: string; note?: string; ticks?: { left?: [number, number]; right?: [number, number] } };
export type SlipGroup = { title: string; note: string; items: Slip[] };

type Props = {
  left: { path: string; title: string; sub: string };
  right: { path: string; title: string; sub: string };
  groups: SlipGroup[];
  legend: { left: string; right: string };
  allowOwn?: boolean;
  tally?: { question: string; left: [number, number]; right: [number, number]; what: string };
  disclosure?: string;
  figures?: { label: string; value: number }[];
};

/** Graded results from this browser session. Module-level so switching tabs does not lose them. */
let board = { n: 0, left: 0, right: 0 };

export function Compare({ left, right, groups, legend, allowOwn, tally, disclosure, figures }: Props) {
  const all = useMemo(() => groups.flatMap((g) => g.items), [groups]);
  const sig = all.map((i) => i.q).join('|');
  const params = useSearchParams();
  const urlIdx = Number(params.get('s'));
  const [sel, setSel] = useState<Slip>(all[Number.isInteger(urlIdx) && urlIdx >= 0 && urlIdx < all.length ? urlIdx : 0]);
  const [score, setScore] = useState(board);
  const [own, setOwn] = useState('');
  const L = useRun();
  const R = useRun();
  const [tl, setTl] = useState<{ both: number; n: number } | null>(null);
  const [tr, setTr] = useState<{ both: number; n: number } | null>(null);
  const [tallying, setTallying] = useState(false);
  const [tallyErr, setTallyErr] = useState<string | null>(null);
  const ownTrim = own.trim();
  const tooShort = ownTrim.length > 0 && ownTrim.length < 3;
  const busy = L.s.status === 'running' || R.s.status === 'running' || tallying;
  const [canStop, setCanStop] = useState(false);
  useEffect(() => {
    if (!busy || tallying) { setCanStop(false); return; }
    const t = window.setTimeout(() => setCanStop(true), 1500);
    return () => window.clearTimeout(t);
  }, [busy, tallying]);

  useEffect(() => { setSel((cur) => all.find((i) => i.q === cur?.q) ?? all[0]); }, [sig]); // eslint-disable-line react-hooks/exhaustive-deps

  const choose = (it: Slip) => {
    setSel(it); setOwn('');
    const u = new URL(window.location.href);
    const i = all.findIndex((x) => x.q === it.q);
    if (i > 0) u.searchParams.set('s', String(i)); else u.searchParams.delete('s');
    window.history.replaceState(null, '', u);
  };

  const runId = useRef(0);
  const counted = useRef(0);
  useEffect(() => {
    if (counted.current === runId.current) return;
    if (L.s.status === 'done' && R.s.status === 'done' && L.s.verdict && R.s.verdict) {
      counted.current = runId.current;
      board = { n: board.n + 1, left: board.left + (L.s.verdict.ok ? 1 : 0), right: board.right + (R.s.verdict.ok ? 1 : 0) };
      setScore(board);
    }
  }, [L.s, R.s]);

  const starting = useRef(false);
  const ask = () => {
    if (starting.current || busy) return;
    starting.current = true;
    window.setTimeout(() => { starting.current = false; }, 700);
    if (tooShort) return;
    const q = own.trim() || sel.q;
    const qid = own.trim() ? undefined : sel.qid;
    runId.current += 1;
    setTl(null); setTr(null);
    L.start(left.path, q, qid);
    R.start(right.path, q, qid);
  };

  const runTally = async () => {
    setTallying(true); setTallyErr(null); setTl(null); setTr(null);
    try {
      const [a, b] = await Promise.all([left.path, right.path].map((p) => getJson<{ both: number; n: number }>(`/api/vx/tally?path=${p}`, 'the four-run tally')));
      setTl(a); setTr(b);
    } catch (e) { setTallyErr((e as Error).message); } finally { setTallying(false); }
  };

  const measuredFor = (side: 'left' | 'right') => {
    const t = sel.ticks?.[side];
    if (!t) return null;
    return <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><span className="text-muted-foreground">Earlier runs of this question:</span><Ticks hits={t[0]} n={t[1]} label={side === 'left' ? left.title : right.title} /></div>;
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[19rem_minmax(0,1fr)]">
      <aside aria-label="Questions" className="hidden min-w-0 lg:block">
        <div className="mb-3 flex items-baseline justify-between gap-2">
          <h2 className="font-mono text-xs uppercase tracking-[0.14em] text-muted-foreground">Questions</h2>
          <span className="font-mono text-xs text-muted-foreground">left: {legend.left} · right: {legend.right}</span>
        </div>
        {all.some((i) => i.ticks) && <p className="mb-4 flex items-center gap-2 text-xs text-muted-foreground"><span className="ticks" aria-hidden><i className="hit" /><i className="miss" /></span>Each block is one earlier run: green matched the known answer, red did not.</p>}
        {groups.map((g) => (
          <div key={g.title} className="mb-5">
            <h3 className="display text-base leading-snug">{g.title}</h3>
            <p className="mb-2 text-xs text-muted-foreground">{g.note}</p>
            <ul className="space-y-1.5">
              {g.items.map((it) => {
                const on = !own.trim() && it.q === sel.q;
                return (
                  <li key={it.q}>
                    <button type="button" aria-pressed={on} disabled={busy} onClick={() => choose(it)}
                      className={`w-full text-left border px-3 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60 ${on ? 'border-primary bg-secondary' : 'border-border bg-card hover:bg-accent'}`}>
                      <span className="block break-words">{it.q}</span>
                      {it.ticks && (
                        <span className="mt-1.5 flex flex-wrap items-center gap-3">
                          {it.ticks.left && <Ticks hits={it.ticks.left[0]} n={it.ticks.left[1]} label={`${legend.left} on ${it.q}`} />}
                          {it.ticks.right && <Ticks hits={it.ticks.right[0]} n={it.ticks.right[1]} label={`${legend.right} on ${it.q}`} />}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
        {allowOwn && (
          <div className="mt-6 border-t border-border pt-4">
            <label htmlFor="own" className="font-mono text-xs uppercase tracking-[0.14em] text-muted-foreground">Ask your own (not graded)</label>
            <textarea id="own" value={own} maxLength={400} rows={2} disabled={busy} onChange={(e) => setOwn(e.target.value)} placeholder="A question about customers, revenue, events or tickets" aria-describedby={tooShort ? 'own-hint' : undefined}
              className="mt-2 w-full border border-input bg-card px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-ring" />
            {tooShort && <p id="own-hint" role="status" className="mt-1 text-xs text-destructive">Write at least 3 characters.</p>}
          </div>
        )}
      </aside>

      <div className="min-w-0">
        <div className="mb-3 lg:hidden">
          <label htmlFor="qpick" className="font-mono text-xs uppercase tracking-[0.14em] text-muted-foreground">Question</label>
          <select id="qpick" value={own.trim() ? '' : sel.q} disabled={busy} onChange={(e) => { const hit = all.find((i) => i.q === e.target.value); if (hit) choose(hit); }}
            className="mt-1 w-full border border-input bg-card px-3 py-2.5 text-base focus-visible:outline-2 focus-visible:outline-ring">
            {own.trim() && <option value="">Your own question</option>}
            {groups.map((g) => (<optgroup key={g.title} label={g.title}>{g.items.map((i) => <option key={i.q} value={i.q}>{i.q}</option>)}</optgroup>))}
          </select>
          {allowOwn && <textarea aria-label="Ask your own question (not graded)" value={own} maxLength={400} rows={2} disabled={busy} onChange={(e) => setOwn(e.target.value)} placeholder="Or type your own question (not graded)" aria-describedby={tooShort ? 'own-hint-m' : undefined} className="mt-2 w-full border border-input bg-card px-3 py-2 text-base focus-visible:outline-2 focus-visible:outline-ring" />}
          {allowOwn && tooShort && <p id="own-hint-m" role="status" className="mt-1 text-xs text-destructive">Write at least 3 characters.</p>}
        </div>
        <div className="relative mb-4 flex flex-wrap items-center gap-3 border border-border bg-card px-5 py-4">
          <p className="display min-w-0 flex-1 text-xl leading-snug break-words">“{own.trim() || sel.q}”</p>
          {!tallying && <button type="button" onClick={() => { L.stop(); R.stop(); }} disabled={!canStop} tabIndex={canStop ? 0 : -1} aria-hidden={!canStop} className={`absolute right-2 top-1 px-3 py-2 text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground sm:static sm:ml-auto sm:py-2.5 ${canStop ? '' : 'invisible'}`}>Stop</button>}
          <button type="button" onClick={ask} disabled={busy || tooShort} className="bg-primary px-5 py-2.5 font-medium text-primary-foreground hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50">Ask both</button>
          {tally && <button type="button" onClick={runTally} disabled={busy} className="border border-primary px-5 py-2.5 font-medium text-primary hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50">Run 4 times</button>}
          
        </div>

        {tally && <p className="-mt-2 mb-3 text-sm text-muted-foreground">Run 4 times asks the same question four times at once and counts how often each side showed both numbers, because one answer proves little.</p>}
        {score.n > 0 && all.some((i) => i.qid) && (
          <p className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-l-2 border-primary pl-3 text-sm" aria-live="polite">
            <span className="font-mono text-xs uppercase tracking-[0.14em] text-muted-foreground">This session, graded</span>
            <span>{legend.left}: <b className="tabular-nums">{score.left} of {score.n}</b> matched the known answer</span>
            <span>{legend.right}: <b className="tabular-nums">{score.right} of {score.n}</b> matched the known answer</span>
          </p>
        )}
        {tally && (tallying || tl || tr || tallyErr) ? (
          <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(100%,22rem),1fr))]" aria-live="polite">
            {[{ t: left, r: tl, m: tally.left }, { t: right, r: tr, m: tally.right }].map(({ t, r, m }) => (
              <section key={t.title} className="border border-border bg-card px-5 py-6">
                <h2 className="display text-xl">{t.title}</h2>
                <p className="mb-4 text-sm text-muted-foreground">{t.sub}</p>
                {tallying && <p className="flex items-center gap-2 text-muted-foreground"><span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-border border-t-primary" aria-hidden />Running four times in parallel</p>}
                {tallyErr && <p role="alert" className="text-destructive">{tallyErr}</p>}
                {r && <><div className="display text-6xl">{r.both} of {r.n}</div><p className="mt-2 text-sm text-muted-foreground">{tally.what}</p></>}
                <p className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3 text-sm"><span className="text-muted-foreground">Earlier runs:</span><Ticks hits={m[0]} n={m[1]} label={`${t.title}, earlier`} /></p>
              </section>
            ))}
          </div>
        ) : (
          <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(100%,22rem),1fr))]">
            <Pane side={left.title} title={left.title} sub={left.sub} run={L.s} figures={figures} tone="plain" measured={measuredFor('left')} />
            <Pane side={right.title} title={right.title} sub={right.sub} run={R.s} figures={figures} tone="good" measured={measuredFor('right')} />
          </div>
        )}
        {disclosure && <p className="mt-4 max-w-3xl text-sm text-muted-foreground">{disclosure}</p>}
      </div>
    </div>
  );
}
