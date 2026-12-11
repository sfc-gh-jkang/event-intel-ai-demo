'use client';

import { useState } from 'react';
import { splitAnswer, tidy, type RunState } from './use-run';

export function Pane({ side, title, sub, run, measured, tone, figures }: { side: string; title: string; sub: string; run: RunState; measured?: React.ReactNode; tone: 'plain' | 'good'; figures?: { label: string; value: number }[] }) {
  const [open, setOpen] = useState(true);
  const { hero, rest } = run.answer ? splitAnswer(run.answer) : { hero: null, rest: '' };
  const pair = run.answer && figures ? figures.map((f) => ({ ...f, found: run.answer!.replace(/,/g, '').includes(String(f.value)) })) : null;
  const both = pair ? pair.every((f) => f.found) : false;
  const v = run.verdict;
  const seconds = run.status === 'running' ? run.elapsed : run.secs;
  return (
    <section aria-label={side} className="min-w-0 flex flex-col border border-border bg-card">
      <header className={`flex flex-wrap items-start justify-between gap-x-3 gap-y-1 border-b border-border px-5 py-4 ${tone === 'good' ? 'bg-secondary' : ''}`}>
        <div className="min-w-0">
          <h2 className="display text-xl leading-tight">{title}</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">{sub}</p>
        </div>
        <div className="text-right font-mono text-sm tabular-nums text-muted-foreground" aria-live="off">
          {seconds !== null && seconds !== undefined ? `${seconds.toFixed(0)}s` : ''}
          {run.steps.length > 0 && <div className="text-xs">{run.steps.length} {run.steps.length === 1 ? 'query' : 'queries'}</div>}
        </div>
      </header>

      <div className="flex-1 px-5 py-6 min-h-[17rem]" aria-live="polite">
        {run.status === 'idle' && <p className="text-muted-foreground">Pick a question, then press Ask both. Nothing runs until you do.</p>}
        {run.status === 'running' && !run.answer && (
          <p className="flex items-center gap-2 text-muted-foreground"><span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-border border-t-primary" aria-hidden />Working. {run.steps.length > 0 ? `Step ${run.steps.length} sent.` : 'Calling the model.'}</p>
        )}
        {run.error && <p role="alert" className="text-destructive">{run.error}</p>}
        {run.answer && (
          <div className="animate-rise">
            {v && (
              <div className="mb-3">
                <span className={`stamp ${v.ok ? 'text-success' : 'text-destructive'}`}>{v.ok ? 'Matches the known answer' : `Does not match · answer is ${v.expected.toLocaleString('en-US')}`}</span>
              </div>
            )}
            {both && pair ? (
              <div className="grid grid-cols-2 gap-4">
                {pair.map((f) => (
                  <div key={f.label} className="min-w-0 border-t-2 border-primary pt-2">
                    <div className="display text-5xl sm:text-6xl">{f.value}</div>
                    <div className="mt-1 font-mono text-xs uppercase tracking-wider text-muted-foreground">{f.label}</div>
                  </div>
                ))}
              </div>
            ) : hero ? (
              <div className={`display break-words ${hero.length > 11 ? 'text-4xl sm:text-5xl' : 'text-6xl sm:text-7xl'} ${v && !v.ok ? 'text-destructive' : ''}`}>{hero}</div>
            ) : null}
            <p className={`${hero || both ? 'mt-3 text-base' : 'text-lg'} whitespace-pre-line text-card-foreground/90 ${run.gaveUp ? 'italic text-muted-foreground' : ''}`}>{both ? tidy(run.answer ?? '') : rest}</p>
          </div>
        )}
      </div>

      {(run.steps.length > 0 || run.agentSql.length > 0) && (
        <div className="border-t border-border px-5 py-3">
          <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="font-mono text-xs uppercase tracking-wider text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
            {open ? 'Hide' : 'Show'} what it ran ({run.steps.length}{run.agentSql.length ? ` + ${run.agentSql.length} generated` : ''})
          </button>
          {open && (
            <ol tabIndex={0} aria-label={`What ${side} ran`} className="mt-3 max-h-[34rem] space-y-3 overflow-y-auto pr-1 focus-visible:outline-2 focus-visible:outline-ring">
              {run.steps.map((s) => (
                <li key={s.n}>
                  <div className="font-mono text-xs uppercase tracking-wider text-muted-foreground">{s.name === 'sql_exec' ? `Query ${s.n}` : 'Question to the agent'}</div>
                  <pre className="sql mt-1 rounded-sm bg-muted p-3">{s.text}</pre>
                </li>
              ))}
              {run.agentSql.map((q, i) => (
                <li key={`a${i}`}>
                  <div className="font-mono text-xs uppercase tracking-wider text-success">SQL the agent generated</div>
                  <pre className="sql mt-1 rounded-sm bg-muted p-3">{q}</pre>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
      {measured && <footer className="border-t border-border px-5 py-3 text-sm">{measured}</footer>}
    </section>
  );
}
