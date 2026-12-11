# Presenter guide

**Use the deployed app** (SAR, serverless): the URL printed by `snow app deploy` (`snow app open` from `app/` opens it), or `snow app open` from `app/`. Details, local run and re-measurement are in `app/README.md`.

The app has its own **presenter page at `/presenter`** (not linked from the demo, so open it by URL on your own screen): a checklist and, per tab, what to run, what to say and what not to say. Its numbers come from the same file as the demo. Keep it on your own screen.

## The story
Seven steps in three acts, in this order: **Act 1, Can you trust the answer?** Claude to Snowflake, One term two meanings, Agent with documents. **Act 2, Make messy data usable.** AI Functions, Match sponsors to companies, Find events by meaning. **Act 3, Look ahead.** Revenue forecast. Each step ends with a handoff line on screen (the Next card); the full text and a cut list for a short slot are on `/presenter`. Keep step 1 in any version.

## How the demo is built (what you can say about it)
* **The raw path cannot read the answer key.** `ANSWER_KEY` lives in `EVENTINTEL_DEMO.EVAL`, which the raw role cannot see. Query history for the last three hours shows 0 reads of the key and 0 reads of raw tables across the 404 statements the agents generated.
* **The raw tool is limited to one database.** The account's `PUBLIC` role can read many unrelated databases and every role inherits it, so the tool itself refuses any statement that reaches another database. It was tested against comment-split names, quoted and mixed-case names, `IDENTIFIER()`, `GET_DDL`, `SHOW DATABASES`, `SHOW ... IN ACCOUNT` and account usage views; the compiler's plan (`EXPLAIN USING JSON`) is the second check. Executed on the live account on 2026-12-11.
* **The agents are told the data is as of 2026-12-10**, the same line the raw prompt has. Without it, date-relative questions drift by a day once the calendar passes that date.
* **Calls go through the SAR SDK as the app's own role.** A deployed app cannot call the account host directly (the platform returns 403 `host_not_allowed`), so the raw path's isolation comes from the tool, a read-only stored procedure running as `EVENTINTEL_RAW_ROLE`.
* The deployed app was verified end to end by browser with a key-pair session token in the request header, not through an interactive Snowflake login.

## What each step can honestly claim (measured 2026-12-11 through the shipping app; step numbers are the ones on screen)
| Step | Claim | Do not say |
|---|---|---|
| 1. Claude to Snowflake | Raw SQL 0/6 on open tickets, fiscal Q3 revenue, fiscal-year revenue and the count of sponsoring companies, and 1/6 on Enterprise customers; agent 6/6 on all eleven questions (66/66). Raw is right on the easy questions (6/6 on Finance active customers and both events questions) and 4/6 on "events for the top sponsor". Median time: raw 34 s and 4 queries, agent 11 s and 1 call (n=66 each). | "Raw always fails." Raw was 5/6 on total customers, 4/6 on the top sponsor and 2/6 on Sales active customers. |
| 2. One term, two meanings | No-rule agent showed both numbers 14 of 48 runs, instructed agent 48 of 48 (two saved batches, 9/24 and 5/24 for the no-rule side, so a live Run 4 times will vary). In the other runs the no-rule agent mostly committed to one number (15 of 24 in the first batch) without saying a second definition exists. | That this is a governed definitions layer. |
| 3. Agent with documents | Policy question: views-only agent 0/16, VERA 16/16 (2026-12-11, scored by the one-business-day fact in the article). | Legacy-table and fiscal-year questions as the contrast (both agents answer them). VERA names the article inline but does not add a Source line, and can add advice that is not in the articles. |
| 4. AI Functions | Topic found 100% (templated, 120) and 93% (messy, 60); audience classified 100% and 98%. About 0.28 credits for the last 180-event refresh. | A price per 1,000 events. The fixed-pattern 0% is a deliberately brittle baseline. |
| 5. Match sponsors to companies | AI_EXTRACT reads sponsor names from 60 rewritten blurbs: all 174 sponsors named in the text were found, and 174 of the 175 names returned were real sponsors of that event (one name was not a sponsor of that event). AI_EXTRACT is not deterministic: an earlier draw found 173 and 173, so quote the page, not a number from memory. All 175 names matched a company, 136 of them sitting on duplicate records. Evidence: Tables `SPONSOR_EXTRACT`, `SPONSOR_MATCHES`, view `COMPANY_DIRECTORY`; scored against `RAW.EVENT_SPONSORS`, which the model never sees. | That it handles attendees, speakers or job titles (the data has none). That names were hard to match: they were not, because duplicates share a domain. |
| 6. Find events by meaning | Cortex Search against a plain keyword match over the same 900 events. Keyword search finds nothing for "protecting a company from ransomware" and "how to hire and keep engineers", and the wrong categories for "machine learning for executives". Evidence: Object `EVENTINTEL_EVENTS_SEARCH` (`SHOW CORTEX SEARCH SERVICES`); 26 search calls in query history; four example questions, probed on 2026-12-11. | That it was scored or beats a tuned search engine. The keyword baseline is deliberately basic. |
| 7. Revenue forecast | Snowflake ML Forecast trained to June 2026, asked for July to November, compared with what was invoiced: 2 of 5 months inside the 90% range, average miss 21%. Plus a three-month forecast. Evidence: Model objects `REVENUE_BACKTEST_MODEL` and `REVENUE_FORECAST_MODEL` (`SHOW SNOWFLAKE.ML.FORECAST`); results in `REVENUE_BACKTEST` and `REVENUE_FORECAST`. | That it is accurate. The page says the range is too narrow for this data. One series only. |

**Variance on reinstall.** AI Functions output is not deterministic. The figures above come from the original measurement run. A fresh install made while preparing this repository for release produced 175 of 175 on the sponsor step in one run, and the live app reads whatever your own install produced. Expect small differences in steps 4 and 5 and re-measure before quoting a number.


## What was executed, and when (2026-12-11)
* **Executed on the live account:** every SQL file via `deploy_objects.sh` (including `13_search_forecast.sql`); the raw tool's guard against 13 legitimate statements (12 ran; a string literal shaped like a three-part name was refused) and 16 attack statements (all refused); agent-generated SQL checked in `QUERY_HISTORY` (404 statements, 0 reads of raw tables or the key); `SHOW` on the dynamic table, semantic views, MCP servers, agents and search service.
* **Measured on the deployed app, with saved answers:** `eval/appresults_1796966492.json`, `eval/appresults_1796966812.json`, `eval/appresults_1796969315.json` (step 1) and `eval/demo45_1796968387.json`, `eval/demo45_1796968548.json` (steps 2 and 3; re-score with `eval/demo45_app.py --rescore`).
* **Tests:** 109 unit tests, a click-through of every button on every tab (including search edge cases: SQL, markup, wildcards, 500 characters, Unicode, blank), a hung-stream test of the 90-second timeout, an axe scan of every tab in light and dark (0 violations), and browser, API-abuse and responsive scripts against the deployed app.
* **Not used:** a governed definitions layer. The AI Functions (step 4) accuracy was re-run on 2026-12-11 (full refresh at 08:50 PT, `DYNAMIC_TABLE_REFRESH_HISTORY`) and gave the same figures as the 2026-12-10 run: 100% and 100% on the original wording, 93% topic and 98% audience on the rewritten copy, 0% for the fixed pattern. The cost card still shows the 2026-12-10 refresh, because the account usage view lags by hours.

## Known live variability
* The Finance active-customers question (step 1) occasionally answers 305 against a known 306, because the agent sometimes picks a one-day-off window. In earlier measurements it was right 6 of 6 and 8 of 8, and wrong in 1 of 2 on one small re-check, so say "usually right" if it happens live.
* AI_EXTRACT is not deterministic, so re-running the sponsor extraction can move its counts by one or two.

## Before you start
Open the app a few minutes early and run one question in step 1: the first load of the day took about 7 seconds in testing. The scoreboard under the Ask button counts graded questions in this browser session only.

## Fallback
`docs/fallback/` holds one screenshot per step from the final build, and `/presenter` lists what to do when something fails and how to answer likely questions.

## Not verified
No governed definitions layer was used. The deployed app was driven by browser with a key-pair session token, not through an interactive Snowsight login.
