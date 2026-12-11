USE ROLE ACCOUNTADMIN;
USE WAREHOUSE EVENTINTEL_WH;
USE SCHEMA EVENTINTEL_DEMO.ANALYTICS;

-- Same views, no disambiguation rule: shows the agent silently picking one definition
CREATE OR REPLACE AGENT EVENTINTEL_AGENT_NAIVE FROM SPECIFICATION $$
models:
  orchestration: claude-sonnet-5-5
instructions:
  orchestration: "The data is as of 2026-12-10. Treat 2026-12-10 as today for any relative period such as the last 12 months, the last 90 days or upcoming."
  response: "Answer concisely with the number first."
tools:
  - tool_spec: {type: cortex_analyst_text_to_sql, name: revenue, description: "Revenue, billing and customers"}
  - tool_spec: {type: cortex_analyst_text_to_sql, name: sales, description: "Sales activity, tickets and customers"}
tool_resources:
  revenue: {semantic_view: "EVENTINTEL_DEMO.ANALYTICS.REVENUE_SV", execution_environment: {type: warehouse, warehouse: EVENTINTEL_WH_NAIVE}}
  sales: {semantic_view: "EVENTINTEL_DEMO.ANALYTICS.SALES_SV", execution_environment: {type: warehouse, warehouse: EVENTINTEL_WH_NAIVE}}
$$;

CREATE OR REPLACE MCP SERVER EVENTINTEL_NAIVE_MCP FROM SPECIFICATION $$
tools:
  - title: "EventIntel agent (no definition governance)"
    name: "eventintel_naive"
    type: "CORTEX_AGENT_RUN"
    identifier: "EVENTINTEL_DEMO.ANALYTICS.EVENTINTEL_AGENT_NAIVE"
    description: "EventIntel revenue, sales and customer questions."
$$;
GRANT USAGE ON AGENT EVENTINTEL_DEMO.ANALYTICS.EVENTINTEL_AGENT_NAIVE TO ROLE EVENTINTEL_GOVERNED_ROLE;
GRANT USAGE ON MCP SERVER EVENTINTEL_DEMO.ANALYTICS.EVENTINTEL_NAIVE_MCP TO ROLE EVENTINTEL_GOVERNED_ROLE;
