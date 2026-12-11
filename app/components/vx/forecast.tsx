'use client';

import { getJson } from '@/lib/vx/api';
import { StepSkeleton } from './skeleton';
import { useEffect, useState } from 'react';
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { FORECAST_SQL } from '@/lib/vx/snippets';

type Back = { month: string; forecast: number; low: number; high: number; actual: number | null; inside: boolean; errPct: number | null };
type Fwd = { month: string; forecast: number; low: number; high: number };
type Data = { history: { month: string; value: number }[]; backtest: Back[]; forward: Fwd[]; trainedThrough: string | null };

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const label = (iso: string) => `${MON[Number(iso.slice(5, 7)) - 1]} ${iso.slice(2, 4)}`;
const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
const k = (n: number) => `$${Math.round(n / 1000)}k`;

function Stat({ v, label: l, sub }: { v: string; label: string; sub?: string }) {
  return (
    <div className="min-w-0 border border-border bg-card px-5 py-5">
      <div className="display text-5xl">{v}</div>
      <p className="mt-2 text-sm text-foreground">{l}</p>
      {sub && <p className="mt-1 text-xs text-muted-foreground">{sub}</p>}
    </div>
  );
}

export function Forecast() {
  const [d, setD] = useState<Data | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    getJson<Data>('/api/vx/forecast', 'the forecast').then(setD).catch((e: Error) => setErr(e.message));
  }, []);
  if (err) return <p role="alert" className="border border-destructive p-4 text-destructive">{err}</p>;
  if (!d) return <StepSkeleton what="the forecast" cards={3} blocks={3} />;
  if (!d.backtest.length || !d.forward.length) return <p role="status" className="border border-border bg-card p-6 text-lg">The forecast tables have no rows yet. Run <code className="font-mono text-base">sql/13_search_forecast.sql</code>.</p>;

  const scored = d.backtest.filter((b) => b.actual !== null);
  const inside = scored.filter((b) => b.inside).length;
  const avgErr = scored.reduce((a, b) => a + (b.errPct ?? 0), 0) / Math.max(scored.length, 1);
  const backStart = d.backtest[0].month;

  const rows = [
    ...d.history.map((h) => ({ month: h.month, actual: h.value as number | null, bt: null as number | null, btBand: null as [number, number] | null, fc: null as number | null, fcBand: null as [number, number] | null })),
    ...d.forward.map((f) => ({ month: f.month, actual: null, bt: null, btBand: null, fc: f.forecast, fcBand: [f.low, f.high] as [number, number] })),
  ].map((r) => {
    const b = d.backtest.find((x) => x.month === r.month);
    return b ? { ...r, bt: b.forecast, btBand: [b.low, b.high] as [number, number] } : r;
  });

  return (
    <div className="space-y-8">
      <p className="display max-w-3xl text-2xl leading-snug">A forecast should come with a range and a track record. This one was tested on months it had not seen.</p>

      <section aria-label="Backtest result" className="grid gap-4 sm:grid-cols-3">
        <Stat v={`${inside} of ${scored.length}`} label="months landed inside the 90% range" sub={`Trained on data through ${label(d.trainedThrough ?? backStart)}, then asked for ${label(backStart)} to ${label(d.backtest.at(-1)!.month)}.`} />
        <Stat v={`${avgErr.toFixed(0)}%`} label="average miss against what was invoiced" sub="Absolute error as a share of the actual month." />
        <Stat v={usd(d.forward.reduce((a, f) => a + f.forecast, 0))} label={`forecast net revenue, ${label(d.forward[0].month)} to ${label(d.forward.at(-1)!.month)}`} sub="Trained on all history. Read it with the miss rate beside it." />
      </section>

      <section aria-label="Chart">
        <h2 className="display mb-2 text-xl">Monthly net revenue, with the forecast</h2>
        <div className="border border-border bg-card p-3" role="img" aria-label={`Line chart of monthly net revenue from ${label(d.history[0].month)} to ${label(d.history.at(-1)!.month)}, with a backtest and a three month forecast shown as shaded ranges. The same numbers are in the tables below.`}>
          <div style={{ height: 340 }}>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={rows} margin={{ top: 10, right: 16, bottom: 0, left: 0 }}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" tickFormatter={label} interval={5} stroke="var(--muted-foreground)" tick={{ fontSize: 12 }} />
                <YAxis tickFormatter={k} width={54} stroke="var(--muted-foreground)" tick={{ fontSize: 12 }} />
                <Tooltip formatter={(v) => (Array.isArray(v) ? `${usd(v[0])} to ${usd(v[1])}` : usd(Number(v)))} labelFormatter={(l) => label(String(l))} contentStyle={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 0 }} />
                <Area dataKey="btBand" name="Backtest 90% range" stroke="none" fill="var(--destructive)" fillOpacity={0.14} isAnimationActive={false} connectNulls />
                <Area dataKey="fcBand" name="Forecast 90% range" stroke="none" fill="var(--primary)" fillOpacity={0.16} isAnimationActive={false} connectNulls />
                <Line dataKey="actual" name="Actual" stroke="var(--foreground)" strokeWidth={2} dot={false} isAnimationActive={false} connectNulls />
                <Line dataKey="bt" name="Backtest forecast" stroke="var(--destructive)" strokeWidth={2} strokeDasharray="5 4" dot={{ r: 3 }} isAnimationActive={false} connectNulls />
                <Line dataKey="fc" name="Forecast" stroke="var(--primary)" strokeWidth={2} strokeDasharray="5 4" dot={{ r: 3 }} isAnimationActive={false} connectNulls />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 px-2 text-xs text-muted-foreground">
            <span><b className="text-foreground">Solid line</b>: invoiced</span>
            <span><span className="text-destructive">Red dashed</span>: what the model predicted for months it had not seen</span>
            <span><span className="text-primary">Green dashed</span>: forecast from here</span>
          </p>
        </div>
      </section>

      <section aria-label="Backtest table">
        <h2 className="display mb-2 text-xl">The test, month by month</h2>
        <div className="overflow-x-auto border border-border bg-card">
          <table className="w-full min-w-[34rem] text-left text-sm">
            <caption className="sr-only">Backtest: forecast compared with what was invoiced</caption>
            <thead className="border-b border-border font-mono text-xs uppercase tracking-wider text-muted-foreground">
              <tr><th scope="col" className="px-4 py-3">Month</th><th scope="col" className="px-4 py-3 text-right">Invoiced</th><th scope="col" className="px-4 py-3 text-right">Forecast</th><th scope="col" className="px-4 py-3 text-right">90% range</th><th scope="col" className="px-4 py-3 text-right">Miss</th><th scope="col" className="px-4 py-3">Result</th></tr>
            </thead>
            <tbody>
              {d.backtest.map((b) => (
                <tr key={b.month} className="border-b border-border last:border-0">
                  <th scope="row" className="px-4 py-3 font-medium">{label(b.month)}</th>
                  <td className="px-4 py-3 text-right tabular-nums">{b.actual !== null ? usd(b.actual) : 'n/a'}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{usd(b.forecast)}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">{usd(b.low)} to {usd(b.high)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{b.errPct !== null ? `${b.errPct.toFixed(0)}%` : 'n/a'}</td>
                  <td className={`px-4 py-3 font-medium ${b.inside ? 'text-success' : 'text-destructive'}`}>{b.inside ? 'Inside the range' : 'Outside the range'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 max-w-3xl text-sm text-muted-foreground">
          {inside / Math.max(scored.length, 1) >= 0.8
            ? `A 90% range should hold about 9 times in 10, and here it held ${inside} of ${scored.length}. `
            : `A 90% range should hold about 9 times in 10, but here it held ${inside} of ${scored.length}, so the range is too narrow for this data. Use the forecast as a direction and plan with a wider band. `}
          The models had at most {d.history.length} months of history to learn from, which is short, and invoices arrive in bursts. It is a planning guide, not a commitment. More history, or inputs such as renewal dates, would help.
        </p>
      </section>

      <section aria-label="Forward forecast table">
        <h2 className="display mb-2 text-xl">The forecast</h2>
        <div className="overflow-x-auto border border-border bg-card">
          <table className="w-full min-w-[26rem] text-left text-sm">
            <caption className="sr-only">Forecast net revenue for the next three months</caption>
            <thead className="border-b border-border font-mono text-xs uppercase tracking-wider text-muted-foreground"><tr><th scope="col" className="px-4 py-3">Month</th><th scope="col" className="px-4 py-3 text-right">Forecast</th><th scope="col" className="px-4 py-3 text-right">90% range</th></tr></thead>
            <tbody>{d.forward.map((f) => (<tr key={f.month} className="border-b border-border last:border-0"><th scope="row" className="px-4 py-3 font-medium">{label(f.month)}</th><td className="px-4 py-3 text-right tabular-nums">{usd(f.forecast)}</td><td className="px-4 py-3 text-right tabular-nums text-muted-foreground">{usd(f.low)} to {usd(f.high)}</td></tr>))}</tbody>
          </table>
        </div>
      </section>

      <section aria-label="How it is built">
        <h2 className="display mb-2 text-xl">How it is built: Snowflake ML Forecast, in SQL</h2>
        <pre className="sql overflow-x-auto border border-border bg-muted p-4">{FORECAST_SQL}</pre>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">Monthly net revenue uses the same definition as the revenue questions elsewhere in this demo: paid invoices, minus discounts and refunds, no test accounts. December 2026 is left out because the month is not finished.</p>
      </section>
    </div>
  );
}
