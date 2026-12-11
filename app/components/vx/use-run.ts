'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export type Step = { n: number; name: string; text: string };
export type Verdict = { ok: boolean; expected: number } | null;
export type RunState = {
  status: 'idle' | 'running' | 'done' | 'error';
  steps: Step[];
  answer: string | null;
  gaveUp: boolean;
  agentSql: string[];
  secs: number | null;
  elapsed: number;
  verdict: Verdict;
  error: string | null;
};

export const IDLE: RunState = { status: 'idle', steps: [], answer: null, gaveUp: false, agentSql: [], secs: null, elapsed: 0, verdict: null, error: null };

export function useRun() {
  const [s, setS] = useState<RunState>(IDLE);
  const es = useRef<EventSource | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const last = useRef(0);

  const cleanup = useCallback(() => {
    es.current?.close();
    es.current = null;
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  }, []);

  useEffect(() => cleanup, [cleanup]);

  const start = useCallback((path: string, q: string, qid?: string) => {
    cleanup();
    const t0 = Date.now();
    last.current = t0;
    setS({ ...IDLE, status: 'running' });
    timer.current = setInterval(() => {
      if (Date.now() - last.current > 90_000) {
        cleanup();
        setS((p) => (p.status === 'running' ? { ...p, status: 'error', error: 'No response for 90 seconds, so this run was stopped. Check the connection and try again.' } : p));
        return;
      }
      setS((p) => (p.status === 'running' ? { ...p, elapsed: (Date.now() - t0) / 1000 } : p));
    }, 250);
    const qs = new URLSearchParams({ path, q });
    if (qid) qs.set('qid', qid);
    const src = new EventSource(`/api/vx/ask?${qs}`);
    es.current = src;
    ['step', 'answer', 'agentsql', 'verdict'].forEach((n) => src.addEventListener(n, () => { last.current = Date.now(); }));
    src.addEventListener('step', (e) => { const d = JSON.parse((e as MessageEvent).data) as Step; setS((p) => ({ ...p, steps: [...p.steps, d] })); });
    src.addEventListener('answer', (e) => { const d = JSON.parse((e as MessageEvent).data) as { text: string; gaveUp?: boolean }; setS((p) => ({ ...p, answer: d.text, gaveUp: !!d.gaveUp })); });
    src.addEventListener('verdict', (e) => { const d = JSON.parse((e as MessageEvent).data) as NonNullable<Verdict>; setS((p) => ({ ...p, verdict: d })); });
    src.addEventListener('agentsql', (e) => { const d = JSON.parse((e as MessageEvent).data) as { sql: string }; setS((p) => ({ ...p, agentSql: [...p.agentSql, d.sql] })); });
    src.addEventListener('done', (e) => {
      const d = JSON.parse((e as MessageEvent).data) as { secs: number; verdict: Verdict };
      setS((p) => ({ ...p, status: 'done', secs: d.secs, verdict: d.verdict ?? p.verdict }));
      cleanup();
    });
    src.addEventListener('error', (e) => {
      const data = (e as MessageEvent).data;
      if (data === undefined) {
        setS((p) => (p.status === 'running' ? { ...p, status: 'error', error: 'The connection dropped before an answer arrived.' } : p));
      } else {
        setS((p) => ({ ...p, status: 'error', error: (JSON.parse(data) as { text: string }).text }));
      }
      cleanup();
    });
  }, [cleanup]);

  const stop = useCallback(() => {
    cleanup();
    setS((p) => (p.status === 'running' ? { ...p, status: 'done', secs: p.elapsed, answer: p.answer ?? `Stopped after ${p.steps.length} ${p.steps.length === 1 ? 'query' : 'queries'}.`, gaveUp: p.answer === null } : p));
  }, [cleanup]);

  return { s, start, stop };
}

/** Turn markdown list dashes that arrive inline into real line breaks. */
export function tidy(text: string): string {
  return text.replace(/\*\*/g, '').replace(/\s+-\s+(?=\d)/g, '\n- ').replace(/\n{3,}/g, '\n\n').trim();
}

/**
 * Split an answer into a hero figure and the rest. Models usually lead with the figure, often in **bold**.
 * Order: a leading bold span that contains a digit, then a leading number phrase. Either way the hero must be short.
 */
export function splitAnswer(text: string): { hero: string | null; rest: string } {
  const raw = text.trim();
  const clean = tidy(raw);
  const bold = raw.match(/^\s*\*\*([^*\n]{1,60}?)\*\*/);
  let hero: string | null = null;
  if (bold && /\d/.test(bold[1])) hero = bold[1].replace(/[.:;,]+$/, '').trim();
  if (!hero) {
    const m = clean.match(/^(\$?\d[\d,]*(?:\.\d+)?(?:\s+[A-Za-z%][A-Za-z&%-]*){0,3})(?=\s*(?:[—:;(.]|\n|$|\s-\s))/);
    if (m) hero = m[1].trim();
  }
  if (!hero || hero.length > 30) return { hero: null, rest: clean };
  const at = clean.indexOf(hero);
  if (at !== 0) return { hero: null, rest: clean };
  return { hero, rest: clean.slice(hero.length).replace(/^[\s*—:;.,-]+/, '').trim() };
}
