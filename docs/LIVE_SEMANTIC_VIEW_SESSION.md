# Live session: build a semantic view with Cortex Code

Preparation notes for a live, unscripted session. Do this with an audience rather than from a recording.

**Not tested.** I have not run Cortex Code on this schema, so nothing here says how long it takes or what it will produce. The "expected" column is what a correct result must contain, checked against the live data on 2026-12-11. Run it once yourself first.

## Starting point
Database `EVENTINTEL_DEMO`, schema `RAW`: nine tables, no comments on any table or column, and no semantic view. The finished version of what you are building is `EVENTINTEL_DEMO.ANALYTICS.REVENUE_SV`, `SALES_SV` and `EVENTS_SV` (source: `sql/02_semantic.sql`). Do not show those first.

## What there is to find (each checked against the data)
| Finding | Evidence | Good result |
|---|---|---|
| `EVENTS_LEGACY` is a stale copy of `EVENTS` | 523 rows, every id is also in `EVENTS`, 331 differ in name, date or status | Left out, or flagged as deprecated |
| Test accounts must be excluded | `ACCOUNTS.IS_TEST` is true for 10 of 400 | Filter on every customer measure |
| Revenue is spread over three columns | `AMOUNT`, `DISCOUNT`, `REFUND`; 457 of 730 invoices have a discount or refund | Net revenue = amount minus discount minus refund |
| Only paid invoices count | Invoice status is PAID (697), VOID (16) or TEST (17). All 17 TEST invoices belong to test accounts | Filter to PAID. Voided invoices are not revenue |
| Fiscal year starts in February | Not in the data. Tell it. | Fiscal year and quarter dimensions |
| The company table repeats companies | 1,200 rows, 481 distinct domains | Count companies by domain, not id |
| "Active customer" has two meanings | Finance: paid invoice in 12 months (306). Sales: activity in 90 days (184) | Two named metrics, not one |
| Nothing has a description | No comments anywhere | Descriptions, synonyms, sample values |

## Answers the finished view must reproduce
These come from `ANSWER_KEY` and match the demo, so a correct view should agree. The date is the data's as-of date, 2026-12-10.
| Question | Answer |
|---|---|
| Open support tickets | 256 |
| Customers | 390 |
| Enterprise customers | 69 |
| Net revenue, fiscal Q3 of FY2026 | 673,182.84 |
| Net revenue, fiscal year 2026 | 1,958,802.15 |
| Active customers, Finance definition | 306 |
| Active customers, Sales definition | 184 |
| Upcoming events | 339 |
| Different companies that sponsor events | 467 |

## Suggested flow
1. Open Cortex Code with the connection to this account. State the goal in one sentence and point it at `EVENTINTEL_DEMO.RAW`. Do not tell it the findings above.
2. Let it explore. Note which findings it discovers unprompted and which you have to supply (fiscal year is the one it cannot discover).
3. Ask it for verified queries, then run each against the answers above.
4. Ask the question that has two answers (active customers) and see whether it asks or guesses.
5. Deploy it, then ask the same question through an agent, as in the demo's first step.

## What to say if it goes wrong
It will not do everything. Say what it missed, add it by hand, and move on. The point is the loop: explore, propose, check against known answers, correct.
