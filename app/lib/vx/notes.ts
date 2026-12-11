import { TAB_IDS } from './story';
import { DEMO4, DEMO5_MEASURED, LATENCY, MEASURED, MEASURED_ON } from './config';

const f = (t: [number, number]) => `${t[0]}/${t[1]}`;
const m = (qid: string) => MEASURED.find((x) => x.qid === qid)!;

export type TabNotes = {
  id: string;
  title: string;
  run: string[];
  say: string[];
  avoid: string[];
};

/** Tab ids in the order they appear on screen. */
export const TAB_ORDER = TAB_IDS;

/** Tab ids to drop first when time is short. */
export const CUT_ORDER = ['6', '8', '3'];

const UNSORTED: TabNotes[] = [
  {
    id: '1',
    title: 'Claude to Snowflake: raw SQL versus a governed agent',
    run: [
      'Start with "How many open support tickets do we have?" and press Ask both. The agent finishes first, so talk through what raw is doing while it explores tables.',
      'The list under each answer shows what ran. On the raw side, check whether it filtered out test accounts. Then point at the stamp on each side.',
      'Run one question from the middle group to show raw is not always wrong, then one from "Where raw SQL is fine".',
      'Invite a question from the audience in the "Ask your own" box. Say it is not graded, because there is no known answer to check it against.',
    ],
    say: [
      `Raw SQL scored ${f(m('Q10').raw)} on open tickets, ${f(m('Q02').raw)} on fiscal Q3 revenue, ${f(m('Q01').raw)} on fiscal-year revenue and ${f(m('Q09').raw)} on Enterprise customers. The agent scored ${f(m('Q10').governed)} on all of them (measured ${MEASURED_ON}, ${m('Q10').raw[1]} runs each).`,
      `Raw took a median of ${LATENCY.raw.secs} seconds and ${LATENCY.raw.calls} queries per question; the agent ${LATENCY.governed.secs} seconds and ${LATENCY.governed.calls} call (${LATENCY.raw.n} and ${LATENCY.governed.n} runs).`,
      'It works until an undocumented rule matters: test accounts, gross versus net revenue, and a fiscal year that starts in February.',
      'The answer key lives in a schema the raw role cannot read, so raw cannot look up the answer. The agents were checked the same way: none of their 404 generated statements touched it.',
      'The raw tool is read-only and limited to the EventIntel database. The agent reads only the semantic views.',
    ],
    avoid: [
      `Do not say raw "always fails". It matched the key on every run of the easy questions, on ${f(m('Q03').raw)} of the total-customers runs and ${f(m('Q05').raw)} of the Sales active customers runs.`,
      'If raw gets a trap question right live, say so plainly and run the next one.',
    ],
  },
  {
    id: '3',
    title: 'AI Functions: free text into columns, in SQL',
    run: [
      'Open the tab. Everything on it is read live from Snowflake. Start with the four accuracy cards: templated text, messy text, audience, and the fixed-pattern baseline.',
      'Point at the red 0% card, then the section under it: it shows the fixed pattern itself, one blurb it handles and one it misses, with both scores. That is the answer if someone asks why 0%.',
      'Scroll to the cost card, then the pipeline: AI_EXTRACT for the topic and AI_CLASSIFY for the audience, wrapped in a Dynamic Table.',
      'Say the messy copy was written once by a smaller model and frozen, as the footnote on the page says.',
    ],
    say: [
      'Topic found for 100% of templated descriptions and 93% of messy ones. Audience classified 100% and 98%.',
      'The refresh for the last 180 events used about 0.28 credits, read from the account usage views.',
      'It is SQL, so it lands in the same governed tables the agents already read.',
    ],
    avoid: [
      'The per-1,000-events figure on the page is for this volume and short text only. It is a measurement of one refresh, not a price.',
      'The fixed pattern scores 100% on the original wording and 0% on the rewritten copy, because none of the rewritten blurbs contain the phrase "aimed at". Say it is a baseline that shows brittleness, not that no pattern could be fixed.',
    ],
  },
  {
    id: '4',
    title: 'One term, two meanings: what "active customer" means',
    run: [
      `Ask the question once. Finance counts ${DEMO4.finance} and Sales counts ${DEMO4.sales}. Both are right for their team.`,
      'Press Run 4 times. Single runs prove little, so show the tally on both sides.',
    ],
    say: [
      `Last measurement (${DEMO4.measured.naive[1]} runs each, two batches of 24): the agent with no rule showed both numbers ${f(DEMO4.measured.naive)}; the instructed agent ${f(DEMO4.measured.instructed)}. The two batches gave 9/24 and 5/24, so expect a live Run 4 times to vary.`,
      'The point is where the definition should live: with a steward, not in each analyst prompt.',
    ],
    avoid: [
      'This is not a governed definitions layer. The right-hand agent holds the definition as an instruction. Say that out loud.',
      'The right-hand agent is a stand-in: an instruction in the agent. Do not call it the ontology.',
    ],
  },
  {
    id: '5',
    title: 'An agent with documents',
    run: [
      'Ask "What is our policy on billing support tickets?" The views-only agent has no document to find.',
      'Ask the combined question next: the policy and the open-ticket count, answered together by VERA.',
    ],
    say: [
      `On the policy question the views-only agent scored ${f(DEMO5_MEASURED.viewsOnly)} and VERA ${f(DEMO5_MEASURED.vera)}.`,
      'The knowledge base is ten synthetic articles, searched with Cortex Search next to Cortex Analyst.',
    ],
    avoid: [
      '"When does our fiscal year start?" is a poor contrast. Both agents answer it, because the views carry it in a comment.',
      'VERA names the article in its sentence but does not reliably add a Source line. It can add advice that is not in the articles.',
    ],
  },
  {
    id: '6',
    title: 'Find events by meaning: Cortex Search',
    run: [
      'Press the first question, "Protecting a company from ransomware". The keyword side finds nothing, because no event description uses those words. The search-by-meaning side returns cybersecurity events.',
      'Press the third question. Keyword search does find events, but in the wrong categories. Then press the fourth: here keywords do fine, which shows the comparison is fair.',
      'Type a question of your own. The upcoming-events filter is applied by Snowflake together with the search.',
    ],
    say: [
      'It is one SQL statement. There is no separate search cluster, embedding job or sync pipeline to run.',
      'The keyword column is a deliberately simple baseline: each word of four or more letters, case-insensitive, ranked by how many words an event contains.',
      'The same service can sit behind an agent as a tool, which is how the knowledge base in the Agent with documents step works.',
    ],
    avoid: [
      'Do not claim it beats a tuned search engine. The baseline here is basic by design.',
      'Do not say it was evaluated for accuracy. We showed four example questions, not a measured score.',
    ],
  },
  {
    id: '8',
    title: 'Match sponsors to companies: AI_EXTRACT and a safe join',
    run: [
      'Read the four cards first: how many sponsors the model found, how many of the names it returned are real, and how many matched a company.',
      'Open the table of one company with several records. The name and domain repeat; industry and country disagree. This is the mess behind every count.',
      'Walk through the three example blurbs: name read, company matched, how many raw records sit behind it.',
    ],
    say: [
      'Reading the names is the easy part. The hard part is deciding which company a name is, and that is a join on the right key, not another model call.',
      'The company table repeats a company under several ids, so the domain is the identity. The same fix is why the agent answers the sponsor question in the first step correctly.',
      'A name with no match is flagged for a person. Nothing is guessed.',
    ],
    avoid: [
      'Do not say it handles attendees, speakers or job titles. The data has only sponsors, and this tab shows only sponsors.',
      'Do not say the names were hard to match. Every name matched here, because duplicates share a domain. A real source with misspellings and abbreviations would not be this clean.',
      'The blurbs are synthetic, rewritten by a model. Real sponsor pages will be messier.',
    ],
  },
  {
    id: '7',
    title: 'Revenue forecast: Snowflake ML Forecast',
    run: [
      'Read the three cards first: how many test months landed inside the range, the average miss, and the forward forecast.',
      'Point at the chart: the red dashed line is what the model predicted for months it had not seen, against the solid line of what was invoiced.',
      'Scroll to the test table. Say plainly which months it missed.',
    ],
    say: [
      'The model was trained on data through June 2026 and asked for July to November. We compared that with what was invoiced.',
      'A forecast without a range and a track record is a guess. Both are on the screen.',
      'It is SQL: one statement to train, one call to forecast, results stored in a table the rest of the demo can read.',
    ],
    avoid: [
      'Do not call it accurate. Read the card: the backtest result is mixed, and the page says so.',
      'Do not present the forward forecast without the miss rate beside it.',
      'Do not extend it beyond revenue. We tested one series only.',
    ],
  },
];

export const NOTES: TabNotes[] = TAB_ORDER.map((id) => UNSORTED.find((n) => n.id === id)!);

export const FALLBACKS: { when: string; do: string }[] = [
  { when: 'A question runs for a long time.', do: 'Press Stop (it appears after 1.5 seconds). The page also stops any run that sends nothing for 90 seconds and says so. Then point at "Earlier runs of this question", which are the saved measurements, and say what they show.' },
  { when: 'Raw SQL gets a trap question right live.', do: 'Say so plainly, then run the next question. Raw is right on the easy questions every time, and 1 in 6 on Enterprise customers.' },
  { when: 'The agent answers 305 where the known answer is 306 (Finance active customers).', do: 'Say it is usually right and this is a one-day window slip. It is listed under known live variability in the guide.' },
  { when: 'A step shows a plain error such as "Could not reach the server".', do: 'Reload. If it persists, the app may be restarting; open the next step and come back. The data tabs read live from Snowflake, so they depend on the warehouse resuming.' },
  { when: 'The page will not load or asks you to sign in again.', do: 'Sign in with your Snowflake login in Chrome. The account has a network policy: if you are on a new network, Snowflake rejects the request until you are on an allowed one (we saw this once on 2026-12-11).' },
  { when: 'Nothing works.', do: 'Use the screenshot pack in docs/fallback/: one full-page image per step, taken from the final build, with the measured numbers in its index.' },
];

export const OBJECTIONS: { ask: string; answer: string; source: string }[] = [
  { ask: 'Is six runs enough?', answer: 'No. They are indicative. Every answer is saved so anyone can recount them, and the gap on the trap questions is large (raw 1 of 30 against the agent 30 of 30 on the five trap questions).', source: 'eval/appresults_*.json; eval/README.md' },
  { ask: 'Is the raw side a straw man?', answer: 'It uses the same model, a read-only SQL tool, and it passes the easy questions every time. It fails when a rule is hidden in the data, such as test accounts or duplicate company records.', source: 'Step 1 results table' },
  { ask: 'Would a better prompt fix raw SQL?', answer: 'For one rule, probably. We did not test that. We did see that telling the agents the date of the data fixed a date drift. The question is where rules live: in a semantic view once, or in every prompt.', source: 'Not tested for raw SQL; the date instruction is in sql/03_agent_mcp.sql' },
  { ask: 'Is this a governed definitions layer?', answer: 'No. The right-hand agent in One term, two meanings holds the definition as an instruction, labelled as a stand-in.', source: 'Step 2 disclosure' },
  { ask: 'What does it cost?', answer: 'Only AI Functions were measured: about 0.28 credits for the last full refresh of 180 short events. Search, agents and the forecast were not costed, and the per-1,000 figure is an extrapolation from short synthetic text.', source: 'Step 4 cost card (account usage view)' },
  { ask: 'Does it match attendees and job titles?', answer: 'Not shown. The data has sponsors only, so step 5 matches sponsor names and stops there.', source: 'Step 5 footnote' },
  { ask: 'Is the forecast accurate?', answer: 'No, and the page says so. Two of five test months landed inside the 90% range, with an average miss of 21%. It is a planning guide.', source: 'Step 7 test table' },
  { ask: 'Does it work on our real data?', answer: 'Everything here is synthetic. The next step is to pick one pipeline and one semantic view and run them on real data with an owner for each.', source: 'Footer' },
];

export const CHECKLIST = [
  'Open the app 5 minutes early and run one question in the first step. The first load of the day took about 7 seconds in testing.',
  'Check the footer: it names the model asking the questions and the model the agents run. They should match what you say.',
  'This page is at /presenter and is deliberately not linked from the demo, so the audience never sees it.',
  'Keep this page on your own screen, not the shared one.',
  'Know the fallbacks and the likely objections below before you start. The guide in docs/PRESENTER_GUIDE.md lists every claim and the run it came from.',
];
