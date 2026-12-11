/** Single source for every claim the app shows. Update here after a re-measurement. */

/** Local dev only: your account identifier as ORG-ACCOUNT (set VX_ACCOUNT). A deployed app does not need it. */
export const ACCOUNT = process.env.VX_ACCOUNT ?? '';
export const HOST = process.env.VX_HOST ?? `${ACCOUNT.toLowerCase().replace(/_/g, '-')}.snowflakecomputing.com`;
export const CLIENT_MODEL = 'claude-sonnet-5';
export const AS_OF = '2026-12-10';
/** When the pass rates below were last measured (not the data's as-of date). */
export const MEASURED_ON = '2026-12-11';

export type PathId = 'raw' | 'governed' | 'naive' | 'vera';

export const PATHS: Record<PathId, { warehouse: string; server: string; tool: string; label: string }> = {
  raw: { warehouse: 'EVENTINTEL_WH', server: 'EVENTINTEL_RAW_MCP', tool: 'sql_exec', label: 'Claude writes its own SQL' },
  governed: { warehouse: 'EVENTINTEL_WH', server: 'EVENTINTEL_AGENT_MCP', tool: 'eventintel_business_data', label: 'Claude asks a Cortex Agent' },
  naive: { warehouse: 'EVENTINTEL_WH_NAIVE', server: 'EVENTINTEL_NAIVE_MCP', tool: 'eventintel_naive', label: 'Agent with no definition rule' },
  vera: { warehouse: 'EVENTINTEL_WH_VERA', server: 'EVENTINTEL_VERA_MCP', tool: 'eventintel_vera', label: 'VERA: views plus knowledge base' },
};

export const isPathId = (v: string | null): v is PathId => v !== null && Object.hasOwn(PATHS, v);

export const SYSTEM_PROMPT =
  `You are a business analyst assistant for EventIntel, an event-intelligence company. Use the provided tools to answer. ` +
  `Today is ${AS_OF}. EventIntel data lives in the EVENTINTEL_DEMO database. ` +
  `Reply with the exact number first (no rounding, no abbreviations like $1.9M), then one short sentence on what you used.`;

/**
 * Measured pass rates, 2026-12-10, through this app's own /api/vx/ask endpoint (eval/app_eval.py), scored against an
 * answer key the raw role cannot read. n is 6 runs per question per side (4 + 2): indicative, not a benchmark.
 * Q11 and Q12 (sponsors): eval/appresults_1797001391.json (6 each, raw and governed).
 * Source files, all run on the deployed app on 2026-12-11: eval/appresults_1796966492.json (raw, 4 each), eval/appresults_1796966812.json (governed, 4 each) and eval/appresults_1796969315.json (both, 2 each).
 */
export const MEASURED: { qid: string; raw: [number, number]; governed: [number, number] }[] = [
  { qid: 'Q10', raw: [0, 6], governed: [6, 6] },
  { qid: 'Q11', raw: [0, 6], governed: [6, 6] },
  { qid: 'Q02', raw: [0, 6], governed: [6, 6] },
  { qid: 'Q01', raw: [0, 6], governed: [6, 6] },
  { qid: 'Q09', raw: [1, 6], governed: [6, 6] },
  { qid: 'Q05', raw: [2, 6], governed: [6, 6] },
  { qid: 'Q03', raw: [5, 6], governed: [6, 6] },
  { qid: 'Q04', raw: [6, 6], governed: [6, 6] },
  { qid: 'Q06', raw: [6, 6], governed: [6, 6] },
  { qid: 'Q07', raw: [6, 6], governed: [6, 6] },
  { qid: 'Q12', raw: [4, 6], governed: [6, 6] },
];

/** Median wall time and tool calls per question, from the same four files as MEASURED (66 runs each). */
export const LATENCY = { raw: { secs: 34, calls: 4, n: 66 }, governed: { secs: 11, calls: 1, n: 66 } };

export const DEMO1_GROUPS: { title: string; note: string; qids: string[] }[] = [
  { title: 'Where raw SQL goes wrong', note: 'Raw matched the known answer on 1 of 30 runs across these five.', qids: ['Q10', 'Q02', 'Q01', 'Q09', 'Q11'] },
  { title: 'Right about half the time', note: 'Raw sometimes finds the rule on its own.', qids: ['Q05', 'Q03', 'Q12'] },
  { title: 'Where raw SQL is fine', note: 'The question states the rule, or no rule applies.', qids: ['Q04', 'Q06', 'Q07'] },
];

export const DEMO4 = {
  question: 'How many active customers do we have?',
  finance: 306,
  sales: 184,
  // Measured 2026-12-11 on the deployed app, two saved files of 24 runs per side (eval/demo45_1796968387.json: 9/24, eval/demo45_1796968548.json: 5/24), scored by eval/demo45_app.py --rescore.
  measured: { naive: [14, 48], instructed: [48, 48] } as Record<string, [number, number]>,
};

export const DEMO5_QUESTIONS = [
  { q: 'What is our policy on billing support tickets?', note: 'The answer lives in a document.' },
  { q: 'What is our policy on billing support tickets, and how many open support tickets do we have?', note: 'Needs a document and a number.' },
  { q: 'When does our fiscal year start?', note: 'Both agents answer: the views carry it in a comment.' },
];
// Measured 2026-12-11 on the deployed app: two saved files of 8 runs per side (same demo45 files), scored by whether the answer states the one-business-day fact from the knowledge base.
export const DEMO5_MEASURED = { viewsOnly: [0, 16] as [number, number], vera: [16, 16] as [number, number] };
