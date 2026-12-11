/** The tour, in the order it is told. Tab ids are the URL values and never change; position on screen comes from this order. */
export type Step = { id: string; name: string; line: string; act: 0 | 1 | 2; bridge: string };

export const ACTS = [
  { name: 'Can you trust the answer?', blurb: 'Why a model asking raw tables gets it wrong, and what fixes it.' },
  { name: 'Make messy data usable', blurb: 'Free text and duplicate records turned into columns and companies, in SQL.' },
  { name: 'Look ahead', blurb: 'From what happened to what is likely next.' },
] as const;

export const STORY: Step[] = [
  { id: '1', name: 'Claude to Snowflake', line: 'Raw SQL versus a governed agent', act: 0,
    bridge: 'Raw SQL goes wrong when a rule is hidden in the data. Next: what happens when the question itself has two right answers.' },
  { id: '4', name: 'One term, two meanings', line: 'What "active customer" means', act: 0,
    bridge: 'A written rule settles a definition. Next: some answers are not in the tables at all.' },
  { id: '5', name: 'Agent with documents', line: 'Numbers and policy in one answer', act: 0,
    bridge: 'The agent now reads tables and documents. Next: the free text itself, turned into columns.' },
  { id: '3', name: 'AI Functions', line: 'Free text into columns, in SQL', act: 1,
    bridge: 'Once text becomes columns, you still need to know which real company a name is.' },
  { id: '8', name: 'Match sponsors to companies', line: 'AI_EXTRACT plus a safe join', act: 1,
    bridge: 'With clean companies and events, people can look things up by meaning instead of keywords.' },
  { id: '6', name: 'Find events by meaning', line: 'Cortex Search next to keyword search', act: 1,
    bridge: 'From finding events to looking ahead: a forecast, tested on months it had not seen.' },
  { id: '7', name: 'Revenue forecast', line: 'Snowflake ML Forecast, with a backtest', act: 2,
    bridge: '' },
];

export const TAB_IDS = STORY.map((s) => s.id);
export const stepIndex = (id: string) => STORY.findIndex((s) => s.id === id);
