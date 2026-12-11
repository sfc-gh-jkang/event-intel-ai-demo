'use client';

import { getJson } from '@/lib/vx/api';
import { StepSkeleton } from './skeleton';
import { useEffect, useState } from 'react';

type Data = {
  totals: { BLURBS: string; NAMES_READ: string; MATCHED: string; NOT_FOUND: string; WITH_DUPLICATES: string; RAW_ROWS: string } | null;
  score: { NAMED_IN_TEXT: string; FOUND: string; CORRECT: string } | null;
  samples: { EVENT_ID: string; BLURB: string; NAME_READ: string; MATCHED_NAME: string | null; MATCHED_DOMAIN: string | null; RECORDS_IN_RAW: string | null; CONFIDENCE: string }[];
  duplicates: { NAME: string; DOMAIN: string; INDUSTRY: string; HQ_COUNTRY: string; EMPLOYEE_BAND: string; COMPANY_ID: string; TOTAL_RECORDS: string }[];
};

const EXTRACT_SQL = `AI_EXTRACT(DESCRIPTION,
  {'sponsors': 'comma separated list of every sponsoring company name, exactly as written'}
):response:sponsors::STRING`;
const MATCH_SQL = `LEFT JOIN COMPANY_DIRECTORY d ON LOWER(d.NAME) = LOWER(n.NAME_READ)
-- COMPANY_DIRECTORY has one row per DOMAIN, because the raw companies table
-- repeats the same company under several COMPANY_IDs`;

function Big({ v, label }: { v: string; label: string }) {
  return (
    <div className="min-w-0 border border-border bg-card px-5 py-5">
      <div className="display text-5xl sm:text-6xl">{v}</div>
      <p className="mt-2 text-sm text-muted-foreground">{label}</p>
    </div>
  );
}

export function Sponsors() {
  const [d, setD] = useState<Data | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    getJson<Data>('/api/vx/sponsors', 'the sponsor matches').then(setD).catch((e: Error) => setErr(e.message));
  }, []);
  if (err) return <p role="alert" className="border border-destructive p-4 text-destructive">{err}</p>;
  if (!d) return <StepSkeleton what="the sponsor matches" cards={4} blocks={4} />;
  if (!d.totals || !d.score || Number(d.totals.NAMES_READ) === 0) return <p role="status" className="border border-border bg-card p-6 text-lg">The sponsor match tables have no rows yet. Run <code className="font-mono text-base">sql/14_sponsor_match.sql</code>.</p>;

  const t = d.totals;
  const s = d.score;
  const names = Number(t.NAMES_READ);
  const pct = (a: string | number, b: string | number) => (Number(b) ? Math.round((Number(a) / Number(b)) * 100) : 0);
  const events = [...new Set(d.samples.map((x) => x.EVENT_ID))];

  return (
    <div className="space-y-8">
      <p className="display max-w-3xl text-2xl leading-snug">Event pages name sponsors in free text. Turning those names into real companies is the hard part.</p>

      <section aria-label="Result" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Big v={`${s.FOUND} of ${s.NAMED_IN_TEXT}`} label="sponsors named in the text that the model found" />
        <Big v={`${s.CORRECT} of ${t.NAMES_READ}`} label="names it returned that really sponsor that event, by the sponsor table the model never saw" />
        <Big v={`${t.MATCHED} of ${t.NAMES_READ}`} label="names matched to a company record" />
        <Big v={`${pct(t.WITH_DUPLICATES, t.NAMES_READ)}%`} label={`of matched names sit on duplicate records (${t.RAW_ROWS} raw rows behind ${t.MATCHED} matches)`} />
      </section>
      <p className="-mt-4 max-w-3xl text-sm text-muted-foreground">Read from {t.BLURBS} rewritten marketing blurbs. “Named in the text” counts sponsors whose name appears in the blurb, because a blurb lists only some of an event’s sponsors. Scored against the sponsor table, which the model never saw.</p>

      <section aria-label="The mess" className="border border-border bg-card px-5 py-5">
        <h2 className="display text-xl">The hidden problem: one company, several records</h2>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">The companies table repeats a company under different ids, and the copies disagree on their details. This is one company as the table holds it. Counting by id would count it {d.duplicates[0]?.TOTAL_RECORDS ?? d.duplicates.length} times{Number(d.duplicates[0]?.TOTAL_RECORDS) > d.duplicates.length ? `. The first ${d.duplicates.length} are shown.` : '.'}</p>
        <div className="mt-3 overflow-x-auto border border-border">
          <table className="w-full min-w-[34rem] text-left text-sm">
            <caption className="sr-only">One company as it appears in the companies table</caption>
            <thead className="border-b border-border font-mono text-xs uppercase tracking-wider text-muted-foreground"><tr><th scope="col" className="px-4 py-2">Id</th><th scope="col" className="px-4 py-2">Name</th><th scope="col" className="px-4 py-2">Domain</th><th scope="col" className="px-4 py-2">Industry</th><th scope="col" className="px-4 py-2">Country</th><th scope="col" className="px-4 py-2">Size</th></tr></thead>
            <tbody>{d.duplicates.map((c) => (<tr key={c.COMPANY_ID} className="border-b border-border last:border-0"><td className="px-4 py-2 tabular-nums">{c.COMPANY_ID}</td><td className="px-4 py-2">{c.NAME}</td><td className="px-4 py-2">{c.DOMAIN}</td><td className="px-4 py-2">{c.INDUSTRY}</td><td className="px-4 py-2">{c.HQ_COUNTRY}</td><td className="px-4 py-2">{c.EMPLOYEE_BAND}</td></tr>))}</tbody>
          </table>
        </div>
        <p className="mt-3 max-w-3xl text-sm text-muted-foreground">The name and the domain are the same on every row. That is what makes the match safe: a name resolves to one company even though several records sit behind it. The other fields disagree, so they cannot be trusted to tell companies apart.</p>
      </section>

      <section aria-label="How it works" className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <h2 className="display mb-2 text-xl">1. Read the names</h2>
          <pre className="sql overflow-x-auto border border-border bg-muted p-4">{EXTRACT_SQL}</pre>
        </div>
        <div className="min-w-0">
          <h2 className="display mb-2 text-xl">2. Match to a company</h2>
          <pre className="sql overflow-x-auto border border-border bg-muted p-4">{MATCH_SQL}</pre>
        </div>
      </section>

      <section aria-label="Examples">
        <h2 className="display mb-2 text-xl">Three blurbs, end to end</h2>
        <div className="space-y-4">
          {events.map((id) => {
            const rows = d.samples.filter((x) => x.EVENT_ID === id);
            return (
              <article key={id} className="border border-border bg-card">
                <p className="max-w-3xl break-words border-b border-border px-5 py-4 text-sm">{rows[0].BLURB.replace(/\*\*/g, '')}</p>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[34rem] text-left text-sm">
                    <caption className="sr-only">Names read from this blurb and the company each one matched</caption>
                    <thead className="border-b border-border font-mono text-xs uppercase tracking-wider text-muted-foreground"><tr><th scope="col" className="px-5 py-2">Name read</th><th scope="col" className="px-5 py-2">Matched company</th><th scope="col" className="px-5 py-2">Domain</th><th scope="col" className="px-5 py-2 text-right">Records in the table</th><th scope="col" className="px-5 py-2">Result</th></tr></thead>
                    <tbody>{rows.map((r) => (
                      <tr key={r.NAME_READ} className="border-b border-border last:border-0">
                        <th scope="row" className="px-5 py-2 font-medium">{r.NAME_READ}</th>
                        <td className="px-5 py-2">{r.MATCHED_NAME ?? 'none'}</td>
                        <td className="px-5 py-2 text-muted-foreground">{r.MATCHED_DOMAIN ?? 'none'}</td>
                        <td className="px-5 py-2 text-right tabular-nums">{r.RECORDS_IN_RAW ?? 'n/a'}</td>
                        <td className={`px-5 py-2 font-medium ${r.CONFIDENCE === 'exact' ? 'text-success' : 'text-destructive'}`}>{r.CONFIDENCE === 'exact' ? 'Matched' : 'Needs a person'}</td>
                      </tr>))}
                    </tbody>
                  </table>
                </div>
              </article>
            );
          })}
        </div>
        <p className="mt-3 max-w-3xl text-sm text-muted-foreground">A name that matches no company is not guessed. It is marked for a person to check{Number(t.NOT_FOUND) === 0 ? `, and none of the ${names} names needed that here` : `. ${t.NOT_FOUND} of the ${names} did`}. This runs in SQL on the same tables as everything else, so it can sit behind your own product too. It reads sponsor names only: the data has no attendee or speaker pages, so this does not show job titles.</p>
      </section>
    </div>
  );
}
