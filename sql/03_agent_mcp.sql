USE ROLE ACCOUNTADMIN;
USE WAREHOUSE EVENTINTEL_WH;
USE SCHEMA EVENTINTEL_DEMO.ANALYTICS;

CREATE OR REPLACE AGENT EVENTINTEL_AGENT
  COMMENT = 'Governed business-data agent over EventIntel revenue, sales and events semantic views'
  FROM SPECIFICATION $$
models:
  orchestration: claude-sonnet-5-5
instructions:
  response: "Answer concisely with the number first. State which definition you used (for example Finance or Sales active customers) and any date basis."
  orchestration: "The data is as of 2026-12-10. Treat 2026-12-10 as today for any relative period such as the last 12 months, the last 90 days or upcoming. Use the revenue tool for revenue, billing and Finance active customers. Use the sales tool for sales activity, support tickets and Sales active customers. Use the events tool for the events catalog. If a question about 'active customers' does not say which definition, answer with both and label them."
tools:
  - tool_spec: {type: cortex_analyst_text_to_sql, name: revenue, description: "Net revenue, fiscal periods, customer counts and Finance active customers"}
  - tool_spec: {type: cortex_analyst_text_to_sql, name: sales, description: "Sales activity, support tickets and Sales active customers"}
  - tool_spec: {type: cortex_analyst_text_to_sql, name: events, description: "Events catalog by category, city and status, and the companies that sponsor them"}
tool_resources:
  revenue: {semantic_view: "EVENTINTEL_DEMO.ANALYTICS.REVENUE_SV", execution_environment: {type: warehouse, warehouse: EVENTINTEL_WH}}
  sales: {semantic_view: "EVENTINTEL_DEMO.ANALYTICS.SALES_SV", execution_environment: {type: warehouse, warehouse: EVENTINTEL_WH}}
  events: {semantic_view: "EVENTINTEL_DEMO.ANALYTICS.EVENTS_SV", execution_environment: {type: warehouse, warehouse: EVENTINTEL_WH}}
$$;

CREATE OR REPLACE MCP SERVER EVENTINTEL_AGENT_MCP FROM SPECIFICATION $$
tools:
  - title: "EventIntel business data agent"
    name: "eventintel_business_data"
    type: "CORTEX_AGENT_RUN"
    identifier: "EVENTINTEL_DEMO.ANALYTICS.EVENTINTEL_AGENT"
    description: "Use for governed EventIntel questions: revenue, customers, sales activity, support tickets and events."
$$;

-- EVENTINTEL_RAW_MCP is defined only in 12_raw_tool.sql (read-only stored procedure, one database). Do not recreate it here.

CREATE ROLE IF NOT EXISTS EVENTINTEL_GOVERNED_ROLE;
GRANT DATABASE ROLE SNOWFLAKE.CORTEX_AGENT_USER TO ROLE EVENTINTEL_GOVERNED_ROLE;
GRANT USAGE ON WAREHOUSE EVENTINTEL_WH TO ROLE EVENTINTEL_GOVERNED_ROLE;
GRANT USAGE ON DATABASE EVENTINTEL_DEMO TO ROLE EVENTINTEL_GOVERNED_ROLE;
GRANT USAGE ON SCHEMA EVENTINTEL_DEMO.ANALYTICS TO ROLE EVENTINTEL_GOVERNED_ROLE;
GRANT SELECT ON ALL SEMANTIC VIEWS IN SCHEMA EVENTINTEL_DEMO.ANALYTICS TO ROLE EVENTINTEL_GOVERNED_ROLE;
GRANT SELECT ON ALL VIEWS IN SCHEMA EVENTINTEL_DEMO.ANALYTICS TO ROLE EVENTINTEL_GOVERNED_ROLE;
GRANT USAGE ON MCP SERVER EVENTINTEL_DEMO.ANALYTICS.EVENTINTEL_AGENT_MCP TO ROLE EVENTINTEL_GOVERNED_ROLE;
GRANT USAGE ON AGENT EVENTINTEL_DEMO.ANALYTICS.EVENTINTEL_AGENT TO ROLE EVENTINTEL_GOVERNED_ROLE;

CREATE ROLE IF NOT EXISTS EVENTINTEL_RAW_ROLE;
GRANT DATABASE ROLE SNOWFLAKE.CORTEX_AGENT_USER TO ROLE EVENTINTEL_RAW_ROLE;
GRANT USAGE ON WAREHOUSE EVENTINTEL_WH TO ROLE EVENTINTEL_RAW_ROLE;
GRANT USAGE ON DATABASE EVENTINTEL_DEMO TO ROLE EVENTINTEL_RAW_ROLE;
GRANT USAGE ON SCHEMA EVENTINTEL_DEMO.RAW TO ROLE EVENTINTEL_RAW_ROLE;
GRANT USAGE ON SCHEMA EVENTINTEL_DEMO.ANALYTICS TO ROLE EVENTINTEL_RAW_ROLE;
GRANT SELECT ON ALL TABLES IN SCHEMA EVENTINTEL_DEMO.RAW TO ROLE EVENTINTEL_RAW_ROLE;

GRANT ROLE EVENTINTEL_GOVERNED_ROLE TO USER __DEMO_USER__;
GRANT ROLE EVENTINTEL_RAW_ROLE TO USER __DEMO_USER__;
