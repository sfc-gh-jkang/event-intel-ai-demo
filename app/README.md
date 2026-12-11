# EventIntel AI on Snowflake

A one-page, interactive proof for the Dec 11 session: the same Claude model answering the same business questions through raw SQL versus a governed Cortex Agent, plus AI Functions enrichment, an ambiguous-definition test and an agent that also reads documents. Synthetic data only.

## Design brief

* **Who and when:** a EventIntel data or engineering lead, with an exec beside them, deciding whether to put a governed agent between Claude and their warehouse. They are in a working session and will interrogate every number.
* **The one question:** when Claude asks Snowflake directly versus through a governed agent, which answer can you trust, and how often?
* **Focal element:** two answers side by side in a huge display serif ("263" against "256"), with a verdict stamp and the measured pass rate under each as a row of ticks (0/4 against 4/4). The numbers are the page.
* **Direction:** audit ledger. Warm paper (#f3eee4) and ink, one verified green and one error vermilion, Fraunces for numbers and headlines, Instrument Sans for text, JetBrains Mono for SQL. Dark mode is an ink-black ledger. Not doing: blue SaaS dashboard, stat-card rows, glass, gradients.
* **Signature detail:** each question is a "slip" stamped MATCH or MISMATCH against an answer key the models cannot read, and the tick strip shows measured pass rates rather than a claim.
* **Next step:** "Ask your own question" runs the same two paths on any question (ungraded), and the footer names the pilot: one pipeline, one semantic view, one owner.
* **Trust:** every claim carries its source, n and date; the answer key lives in a schema the raw role cannot read; synthetic data is stated on every screen.

## What it is

A Snowflake App Runtime app (Next.js, serverless compute) with four views over one synthetic EventIntel-like dataset (`EVENTINTEL_DEMO`):

| Tab | What it shows | Where the data comes from |
|---|---|---|
| 1 Claude to Snowflake | The same Claude model answering through a raw-SQL MCP tool and through a Cortex Agent MCP tool, stamped against an answer key | `/api/vx/ask`, MCP servers `EVENTINTEL_RAW_MCP` and `EVENTINTEL_AGENT_MCP` |
| 3 AI Functions | Accuracy of `AI_EXTRACT` and `AI_CLASSIFY` on templated and messy text, the pipeline SQL, and the measured cost | `/api/vx/enrich`, `EVENTINTEL_DEMO.ENRICHED` |
| 4 One term, two meanings | An agent with no definition rule beside one told how to handle "active customer", with a four-run tally | `/api/vx/ask`, `/api/vx/tally` |
| 5 Agent with documents | Views-only agent beside VERA (views plus Cortex Search) | `/api/vx/ask` |

Every on-screen claim lives in `lib/vx/config.ts` with its method and date.

## How it reaches Snowflake

* **Deployed:** the app runs as `EVENTINTEL_APP_ROLE` and reaches MCP servers and the Cortex chat API only through the SAR SDK (`snowflake.fetch`). The platform's egress proxy blocks direct calls to the account host (HTTP 403, `host_not_allowed`), so no credential, secret or external access integration is used.
* **Raw path privilege:** the raw MCP tool is the stored procedure `EVENTINTEL_DEMO.RAW.RUN_SQL`, `EXECUTE AS OWNER` with `EVENTINTEL_RAW_ROLE`, read-only. The app role cannot widen what that path can see; it cannot read `EVENTINTEL_DEMO.EVAL.ANSWER_KEY` or the curated views through it (checked from the deployed app).
* **Local:** `npm run dev`, then open `http://localhost:3100` (not 127.0.0.1). A stand-in user `EVENTINTEL_APP_DEV_USER` with the same role signs a key-pair JWT from `~/.snowflake/keys/eventintel_raw.p8`. Start it with `env -i HOME=$HOME PATH=$PATH` so it uses the demo account.
* **Attribution:** the two agents shown side by side run on different warehouses (`EVENTINTEL_WH_NAIVE`, `EVENTINTEL_WH_VERA`), so the SQL each generated is read from query history per warehouse. Two visitors on the same pane at once could see each other's SQL.

## Run and deploy

```
npm ci && npm run dev                                    # local
npm test && npm run build                                # gate
env -i HOME=$HOME PATH=$PATH snow app deploy --verbose -c <your-connection> --role EVENTINTEL_APP_ROLE
```

Re-measure after any change to a tool, an agent or the data: `uv run eval/app_eval.py <base-url> 4 Q10,Q02,Q01,Q05,Q09 raw,governed` (from the repo root), then update `MEASURED` in `lib/vx/config.ts`.

## Known limits

* The Find events by meaning and Revenue forecast steps are read live from Snowflake objects created by `sql/13_search_forecast.sql`. n is 6 runs per question per side for Claude to Snowflake, 48 for tab 4, 16 for tab 5. Indicative, not a benchmark.
* No governed definitions layer is used; the right-hand agent in One term, two meanings is an instruction, labelled as a stand-in.
* The per-1,000-events cost in AI Functions is extrapolated from 180 short events.
* The app is private to roles with access to the service. Sharing it with anyone else needs a grant on the application service.
