import type { Metadata } from 'next';
import Link from 'next/link';
import { MEASURED_ON } from '@/lib/vx/config';
import { CHECKLIST, NOTES, CUT_ORDER, FALLBACKS, OBJECTIONS } from '@/lib/vx/notes';
import { ACTS, STORY } from '@/lib/vx/story';

export const metadata: Metadata = { title: 'Presenter notes · EventIntel AI demo', robots: { index: false } };

export default function Presenter() {
  return (
    <main className="mx-auto max-w-4xl px-4 pb-16 sm:px-8">
      <header className="pt-8">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">For the presenter · keep off the shared screen</p>
        <h1 className="display mt-2 text-4xl sm:text-5xl">Presenter notes</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">Numbers come from the same file the demo reads, measured {MEASURED_ON} through the deployed app. Runs are small (4 to 48 each), so treat them as indicative.</p>
        <p className="mt-4"><Link href="/" className="underline underline-offset-4">Back to the demo</Link></p>
      </header>

      <section aria-labelledby="before" className="mt-10 border border-border bg-card px-6 py-5">
        <h2 id="before" className="display text-2xl">Before you start</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5">{CHECKLIST.map((c) => <li key={c}>{c}</li>)}</ul>
      </section>

      <section aria-labelledby="story" className="mt-10">
        <h2 id="story" className="display text-2xl">The story, in order</h2>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">Seven steps in three acts. Each step ends with a handoff line, shown on screen as the Next card. Say it out loud, then press Next.</p>
        <ol className="mt-4 space-y-4">
          {ACTS.map((a, ai) => (
            <li key={a.name} className="border border-border bg-card px-5 py-4">
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-muted-foreground">Act {ai + 1}</p>
              <h3 className="display text-xl">{a.name}</h3>
              <p className="text-sm text-muted-foreground">{a.blurb}</p>
              <ol className="mt-3 space-y-2">
                {STORY.map((s, i) => s.act === ai && (
                  <li key={s.id} className="text-sm"><b>{i + 1}. {s.name}.</b>{s.bridge ? <span className="text-muted-foreground"> Handoff: {s.bridge}</span> : <span className="text-muted-foreground"> Close with the next step: pick one pipeline and one semantic view, and name an owner for each.</span>}</li>
                ))}
              </ol>
            </li>
          ))}
        </ol>
        <p className="mt-4 max-w-3xl text-sm"><b>If the slot is short,</b> cut from the end of this list first: {CUT_ORDER.map((id) => STORY.findIndex((s) => s.id === id) + 1 + '. ' + STORY.find((s) => s.id === id)!.name).join(', then ')}. Keep step 1 in any version: it is the point of the whole demo.</p>
      </section>

      {NOTES.map((n, i) => (
        <section key={n.id} aria-labelledby={`t${n.id}`} className="mt-10">
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">No. {i + 1}</p>
          <h2 id={`t${n.id}`} className="display text-3xl">{n.title}</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <div className="border border-border bg-card px-5 py-4">
              <h3 className="font-mono text-xs uppercase tracking-[0.14em] text-muted-foreground">Run it</h3>
              <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm">{n.run.map((r) => <li key={r}>{r}</li>)}</ol>
            </div>
            <div className="border border-border bg-card px-5 py-4">
              <h3 className="font-mono text-xs uppercase tracking-[0.14em] text-success">Say</h3>
              <ul className="mt-2 list-disc space-y-2 pl-5 text-sm">{n.say.map((r) => <li key={r}>{r}</li>)}</ul>
            </div>
            <div className="border border-destructive/60 bg-card px-5 py-4">
              <h3 className="font-mono text-xs uppercase tracking-[0.14em] text-destructive">Do not say</h3>
              <ul className="mt-2 list-disc space-y-2 pl-5 text-sm">{n.avoid.map((r) => <li key={r}>{r}</li>)}</ul>
            </div>
          </div>
        </section>
      ))}

      <section aria-labelledby="fallbacks" className="mt-12">
        <h2 id="fallbacks" className="display text-3xl">When something fails</h2>
        <dl className="mt-4 grid gap-3 md:grid-cols-2">
          {FALLBACKS.map((f) => (
            <div key={f.when} className="border border-border bg-card px-5 py-4">
              <dt className="font-medium">{f.when}</dt>
              <dd className="mt-1 text-sm text-muted-foreground">{f.do}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="objections" className="mt-12">
        <h2 id="objections" className="display text-3xl">Likely questions</h2>
        <div className="mt-4 overflow-x-auto border border-border bg-card">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <caption className="sr-only">Likely questions, honest answers and where each answer comes from</caption>
            <thead className="border-b border-border font-mono text-xs uppercase tracking-wider text-muted-foreground"><tr><th scope="col" className="px-4 py-3">They ask</th><th scope="col" className="px-4 py-3">Say</th><th scope="col" className="px-4 py-3">Source</th></tr></thead>
            <tbody>
              {OBJECTIONS.map((o) => (
                <tr key={o.ask} className="border-b border-border align-top last:border-0">
                  <th scope="row" className="px-4 py-3 font-medium">{o.ask}</th>
                  <td className="px-4 py-3">{o.answer}</td>
                  <td className="px-4 py-3 text-muted-foreground">{o.source}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
