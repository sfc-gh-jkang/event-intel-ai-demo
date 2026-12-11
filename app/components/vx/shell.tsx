'use client';

import { getJson } from '@/lib/vx/api';
import { useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ThemeToggle } from '@/components/theme-toggle';
import { Compare, type SlipGroup } from './compare';
import { Enrich } from './enrich';
import { Find } from './find';
import { Sponsors } from './sponsors';
import { Forecast } from './forecast';
import { ACTS, STORY, stepIndex } from '@/lib/vx/story';
import { GLOSSARY } from '@/lib/vx/glossary';

type Cfg = {
  asOf: string;
  groups: { title: string; note: string; items: { qid: string; question: string; measured?: { raw: [number, number]; governed: [number, number] } }[] }[];
  demo4: { question: string; finance: number; sales: number; measured: Record<string, [number, number]> };
  demo5: { questions: { q: string; note: string }[]; measured: { viewsOnly: [number, number]; vera: [number, number] } };
};

const HEADLINES: Record<string, [string, string]> = {
  '1': ['Same model. Same question.', 'Which answer would you sign?'],
  '3': ['Free text in. Columns out.', 'All of it in SQL.'],
  '4': ['One word, two meanings.', 'What does the agent do?'],
  '5': ['Numbers and policy,', 'answered together.'],
  '6': ['Say what you mean.', 'Find the event.'],
  '7': ['A forecast with a range', 'and a track record.'],
  '8': ['Names in free text,', 'matched to real companies.'],
};

const INTROS: Record<string, string> = {
  '1': 'Both sides are the same Claude model asking the same question of the same EventIntel data. Each answer is checked against the known correct number, which is kept where the raw side cannot read it.',
  '3': 'Everything below is read live from Snowflake. Accuracy is checked against facts planted when the data was generated.',
  '4': 'Finance and Sales count “active customers” differently. Watch whether each agent tells you which one it used.',
  '8': 'Sponsor names read out of event blurbs with AI_EXTRACT, then matched to company records in SQL.',
  '6': 'The same 900 events searched two ways. Everything here runs inside Snowflake.',
  '7': 'Snowflake ML Forecast on monthly revenue, tested on months it had not seen.',
  '5': 'Same business data, plus ten help articles on the right. Live answers here are not graded; the counts shown are from earlier runs.',
};

const TABS = STORY;

/** Only the question-and-answer steps need the question list from the server. The others read their own data. */
const NEEDS_CONFIG = new Set(['1', '4', '5']);

export function Shell() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const tab = TABS.some((t) => t.id === params.get('tab')) ? (params.get('tab') as string) : '1';
  const [cfg, setCfg] = useState<Cfg | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    getJson<Cfg>('/api/vx/config', 'the question list').then(setCfg).catch((e: Error) => setErr(e.message));
  }, []);

  const at = Math.max(stepIndex(tab), 0);
  const step = STORY[at];
  const nextStep = STORY[at + 1];
  const prevStep = STORY[at - 1];
  const go = (id: string) => router.push(`${pathname}?tab=${id}`, { scroll: false });

  const d1: SlipGroup[] = (cfg?.groups ?? []).map((g) => ({ title: g.title, note: g.note, items: g.items.map((i) => ({ q: i.question, qid: i.qid, ticks: i.measured ? { left: i.measured.raw, right: i.measured.governed } : undefined })) }));

  return (
    <div className="mx-auto max-w-[88rem] px-4 pb-16 sm:px-8">
      <header className="pt-6 sm:pt-8">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">EventIntel · synthetic-data demo</p>
            <h1 className="display mt-2 text-4xl leading-[1.05] sm:text-5xl lg:text-6xl">{HEADLINES[tab][0]}<br className="hidden sm:block" /> {HEADLINES[tab][1]}</h1>
          </div>
          <ThemeToggle />
        </div>
        <p className="mt-4 max-w-3xl text-base text-muted-foreground">{INTROS[tab]} The data is synthetic and was generated as of {cfg?.asOf ?? '2026-12-10'}, so “today” in every question means that date.</p>
        <p className="mt-3 font-mono text-xs uppercase tracking-[0.14em] text-muted-foreground" aria-label={`Act ${step.act + 1} of ${ACTS.length}: ${ACTS[step.act].name}. Step ${at + 1} of ${STORY.length}.`}>
          <span className="text-foreground">Act {step.act + 1} of {ACTS.length}</span> · {ACTS[step.act].name} · Step {at + 1} of {STORY.length}
        </p>
        <nav aria-label="Demos" className="mt-8 grid grid-cols-2 gap-2 border-b border-border pb-0 md:grid-cols-4 xl:grid-cols-7">
          {TABS.map((t, i) => (
            <button key={t.id} type="button" onClick={() => go(t.id)} aria-current={tab === t.id ? 'page' : undefined}
              className={`flex min-w-0 flex-col items-start justify-start border border-b-0 px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-ring ${tab === t.id ? 'border-border bg-card' : 'border-transparent hover:bg-accent'}`}>
              <span className="block font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">No. {i + 1} · Act {t.act + 1}</span>
              <span className="display block text-lg leading-tight">{t.name}</span>
              <span className="mt-0.5 hidden text-xs text-muted-foreground sm:block">{t.line}</span>
            </button>
          ))}
        </nav>
      </header>

      <main className="pt-8">
        {err && NEEDS_CONFIG.has(tab) && <p role="alert" className="border border-destructive p-4 text-destructive">{err}</p>}
        {!err && !cfg && NEEDS_CONFIG.has(tab) && (
          <div className="grid gap-6 lg:grid-cols-[19rem_minmax(0,1fr)]" aria-busy="true" aria-label="Loading the question set">
            <div className="space-y-3">{[0, 1, 2, 3].map((i) => <div key={i} className="h-16 animate-pulse border border-border bg-muted" />)}</div>
            <div className="space-y-4"><div className="h-20 animate-pulse border border-border bg-muted" /><div className="grid gap-4 md:grid-cols-2"><div className="h-72 animate-pulse border border-border bg-muted" /><div className="h-72 animate-pulse border border-border bg-muted" /></div></div>
          </div>
        )}
        {tab === '1' && cfg && (
          <Compare
            left={{ path: 'raw', title: 'Claude writes its own SQL', sub: 'One tool: run SQL on the raw tables, over an MCP server' }}
            right={{ path: 'governed', title: 'Claude asks a Cortex Agent', sub: 'One tool: ask an agent that reads the semantic views' }}
            groups={d1} legend={{ left: 'raw SQL', right: 'agent' }} allowOwn
            disclosure="Raw SQL passes the easy questions, and sometimes finds the test-account flag on its own. It works until an undocumented rule matters. The coloured blocks are earlier runs, measured on 2026-12-11 (6 per question) and scored against the known answer."
          />
        )}
        {tab === '3' && <Enrich />}
        {tab === '6' && <Find />}
        {tab === '7' && <Forecast />}
        {tab === '8' && <Sponsors />}
        {tab === '4' && cfg && (
          <Compare
            left={{ path: 'naive', title: 'Agent with no definition rule', sub: 'Same views, no instruction' }}
            right={{ path: 'governed', title: 'Agent told how to treat two definitions', sub: 'Stands in for a definition your data team has approved' }}
            groups={[{ title: 'One term, two meanings', note: `Finance says ${cfg.demo4.finance}. Sales says ${cfg.demo4.sales}. Both are right.`, items: [{ q: cfg.demo4.question }] }]}
            legend={{ left: 'no rule', right: 'with rule' }} figures={[{ label: 'Finance', value: cfg.demo4.finance }, { label: 'Sales', value: cfg.demo4.sales }]}
            tally={{ question: cfg.demo4.question, left: cfg.demo4.measured.naive, right: cfg.demo4.measured.instructed, what: `runs showed both the Finance number (${cfg.demo4.finance}) and the Sales number (${cfg.demo4.sales}).` }}
            disclosure="This is not a governed definitions layer. The right-hand agent is a stand-in: an instruction in the agent. One run proves little, so use Run 4 times."
          />
        )}
        {tab === '5' && cfg && (
          <Compare
            left={{ path: 'governed', title: 'Agent over semantic views only', sub: 'Numbers, no documents' }}
            right={{ path: 'vera', title: 'VERA: views plus knowledge base', sub: 'VERA is our name for an agent that also reads ten help articles' }}
            groups={[{ title: 'Ask something only a document knows', note: `Measured: views-only ${cfg.demo5.measured.viewsOnly[0]}/${cfg.demo5.measured.viewsOnly[1]}, VERA ${cfg.demo5.measured.vera[0]}/${cfg.demo5.measured.vera[1]} on the policy question.`, items: cfg.demo5.questions.map((x, i) => ({ q: x.q, ticks: i === 0 ? { left: cfg.demo5.measured.viewsOnly, right: cfg.demo5.measured.vera } : undefined })) }]}
            legend={{ left: 'views only', right: 'VERA' }} allowOwn
            disclosure="The knowledge base is ten synthetic articles. VERA names the article it used in the sentence but does not reliably add a separate Source line. It can still add advice that is not in the articles, so read answers to open how-to questions with care."
          />
        )}
      </main>

      <nav aria-label="Story navigation" className="mt-12 flex flex-wrap items-stretch justify-between gap-4 border border-border bg-card px-5 py-4">
        {prevStep ? (
          <button type="button" onClick={() => { go(prevStep.id); window.scrollTo({ top: 0 }); }} className="min-w-0 text-left text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
            <span className="block font-mono text-xs uppercase tracking-[0.14em]">Back</span>{prevStep.name}
          </button>
        ) : <span />}
        {nextStep ? (
          <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-4 sm:flex-nowrap">
            <p className="min-w-0 max-w-xl text-sm text-muted-foreground sm:text-right">{step.bridge}</p>
            <button type="button" onClick={() => { go(nextStep.id); window.scrollTo({ top: 0 }); }} className="shrink-0 bg-primary px-5 py-2.5 text-left font-medium text-primary-foreground hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
              <span className="block font-mono text-xs font-normal uppercase tracking-[0.14em] opacity-80">Next</span>{nextStep.name}
            </button>
          </div>
        ) : (
          <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-4">
            <p className="min-w-0 max-w-xl text-sm text-muted-foreground sm:text-right">That is the tour. The next step is to pick one pipeline and one semantic view to pilot, and name an owner for each.</p>
            <button type="button" onClick={() => { go(STORY[0].id); window.scrollTo({ top: 0 }); }} className="shrink-0 border border-primary px-5 py-2.5 font-medium text-primary hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">Back to the start</button>
          </div>
        )}
      </nav>

      <p className="sr-only" role="status" aria-live="polite">{`Step ${at + 1} of ${STORY.length}: ${step.name}`}</p>

      <section aria-label="Words used in this demo" className="mt-8">
      <details className="border border-border bg-card px-5 py-3 text-sm">
        <summary className="-my-3 flex min-h-11 cursor-pointer items-center font-medium focus-visible:outline-2 focus-visible:outline-ring">Words used in this demo</summary>
        <dl className="mt-3 grid gap-x-8 gap-y-3 md:grid-cols-2">
          {GLOSSARY.map((g) => (<div key={g.term}><dt className="font-medium">{g.term}</dt><dd className="text-muted-foreground">{g.meaning}</dd></div>))}
        </dl>
      </details>
      </section>

      <footer className="mt-8 border-t border-border pt-6 text-sm text-muted-foreground">
        <p className="max-w-3xl">Next step: pick one pipeline and one semantic view to pilot, and name an owner for each. Models: the Claude asking the questions is claude-sonnet-5 (through the Cortex REST API); the agents run claude-sonnet-5-5.</p>
      </footer>
    </div>
  );
}
