USE ROLE ACCOUNTADMIN;
USE WAREHOUSE EVENTINTEL_WH;
USE SCHEMA EVENTINTEL_DEMO.ANALYTICS;

-- Synthetic help articles and event briefs (generated once, frozen)
CREATE TABLE IF NOT EXISTS DOCS AS
WITH topics AS (
  SELECT column1 AS DOC_ID, column2 AS KIND, column3 AS TITLE, column4 AS FACTS FROM VALUES
  (1,'help','How billing and invoices work','Invoices are issued annually in advance. Net amount equals gross amount minus discounts minus refunds. Void invoices are excluded from revenue. Test accounts never count toward revenue.'),
  (2,'help','Fiscal calendar','EventIntel fiscal year starts February 1. FY2026 runs 2026-02-01 to 2027-01-31. Fiscal Q1 is Feb-Apr, Q2 May-Jul, Q3 Aug-Oct, Q4 Nov-Jan.'),
  (3,'help','What counts as an active customer','Finance counts an account as active if it has a paid invoice in the last 12 months. Sales counts an account as engaged if it had any sales activity in the last 90 days. The two numbers differ on purpose.'),
  (4,'help','How event data is sourced','Events come from scraping, partner feeds and manual entry. The SOURCE column records which. Legacy event tables are deprecated and should not be queried.'),
  (5,'help','Ticket tiers and pricing','Each event has General, VIP and Exhibitor tiers. VIP is roughly 2.2x General and Exhibitor roughly 3.5x General.'),
  (6,'help','Support ticket handling','Support tickets are categorized as billing, data quality, access or how-to. Billing tickets are answered within one business day.'),
  (7,'help','Sponsor tiers','Sponsors are Gold, Silver or Bronze. Gold sponsors get top placement in event listings.'),
  (8,'help','Segment definitions','Enterprise, Mid-Market and SMB segments are assigned at signup based on employee count and contract size.'),
  (9,'brief','Playbook: preparing for an AI & Data event','Check which sponsors are attending, review audience seniority, and prepare talking points on agentic analytics and data governance.'),
  (10,'brief','Playbook: following up after an event','Contact attendees within 48 hours, reference the session topic, and log the touch as sales activity.')
)
SELECT DOC_ID, KIND, TITLE,
  TRIM(AI_COMPLETE('claude-haiku-4-5', 'Write a 120-word internal knowledge-base article titled "' || TITLE || '" for EventIntel staff. It must state these facts exactly and not contradict them: ' || FACTS || ' Output only the article text.')::STRING, '"') AS BODY
FROM topics;

CREATE OR REPLACE CORTEX SEARCH SERVICE EVENTINTEL_DOCS_SEARCH
  ON BODY ATTRIBUTES KIND, TITLE
  WAREHOUSE = EVENTINTEL_WH TARGET_LAG = '1 day'
AS SELECT DOC_ID, KIND, TITLE, BODY FROM DOCS;

CREATE OR REPLACE AGENT EVENTINTEL_VERA FROM SPECIFICATION $$
models:
  orchestration: claude-sonnet-5-5
instructions:
  response: "Answer concisely. Put the answer first. When any part of the answer comes from the knowledge base, end with a line starting Source: followed by the article title. If the knowledge base has nothing relevant, say so instead of guessing."
  orchestration: "The data is as of 2026-12-10. Treat 2026-12-10 as today for any relative period such as the last 12 months, the last 90 days or upcoming. Use revenue, sales and events tools for numbers. Use the knowledge_base tool for how-to, definitions, policies and playbooks. For questions needing both, use both."
tools:
  - tool_spec: {type: cortex_analyst_text_to_sql, name: revenue, description: "Net revenue, fiscal periods, customer counts, Finance active customers"}
  - tool_spec: {type: cortex_analyst_text_to_sql, name: sales, description: "Sales activity, support tickets, Sales active customers"}
  - tool_spec: {type: cortex_analyst_text_to_sql, name: events, description: "Events catalog by category, city and status, and the companies that sponsor them"}
  - tool_spec: {type: cortex_search, name: knowledge_base, description: "Internal help articles and playbooks: billing rules, fiscal calendar, definitions, event sourcing, support policy"}
tool_resources:
  revenue: {semantic_view: "EVENTINTEL_DEMO.ANALYTICS.REVENUE_SV", execution_environment: {type: warehouse, warehouse: EVENTINTEL_WH_VERA}}
  sales: {semantic_view: "EVENTINTEL_DEMO.ANALYTICS.SALES_SV", execution_environment: {type: warehouse, warehouse: EVENTINTEL_WH_VERA}}
  events: {semantic_view: "EVENTINTEL_DEMO.ANALYTICS.EVENTS_SV", execution_environment: {type: warehouse, warehouse: EVENTINTEL_WH_VERA}}
  knowledge_base: {name: "EVENTINTEL_DEMO.ANALYTICS.EVENTINTEL_DOCS_SEARCH", max_results: 3}
$$;

CREATE OR REPLACE MCP SERVER EVENTINTEL_VERA_MCP FROM SPECIFICATION $$
tools:
  - title: "EventIntel VERA agent"
    name: "eventintel_vera"
    type: "CORTEX_AGENT_RUN"
    identifier: "EVENTINTEL_DEMO.ANALYTICS.EVENTINTEL_VERA"
    description: "EventIntel assistant for numbers (revenue, customers, events, tickets) and internal how-to and policy questions."
$$;
GRANT USAGE ON CORTEX SEARCH SERVICE EVENTINTEL_DOCS_SEARCH TO ROLE EVENTINTEL_GOVERNED_ROLE;
GRANT USAGE ON AGENT EVENTINTEL_VERA TO ROLE EVENTINTEL_GOVERNED_ROLE;
GRANT USAGE ON MCP SERVER EVENTINTEL_VERA_MCP TO ROLE EVENTINTEL_GOVERNED_ROLE;
