USE ROLE ACCOUNTADMIN;
GRANT CREATE PROCEDURE ON SCHEMA EVENTINTEL_DEMO.RAW TO ROLE EVENTINTEL_RAW_ROLE;
GRANT USAGE ON WAREHOUSE EVENTINTEL_WH TO ROLE EVENTINTEL_RAW_ROLE;

-- The raw path's tool. EXECUTE AS OWNER means the SQL runs with EVENTINTEL_RAW_ROLE's privileges,
-- whoever calls it, so the app's service identity cannot widen what the raw path can see.
USE ROLE EVENTINTEL_RAW_ROLE;
USE WAREHOUSE EVENTINTEL_WH;
USE SCHEMA EVENTINTEL_DEMO.RAW;
CREATE OR REPLACE PROCEDURE EVENTINTEL_DEMO.RAW.RUN_SQL(SQL STRING)
  RETURNS VARIANT
  LANGUAGE PYTHON
  RUNTIME_VERSION = '3.12'
  PACKAGES = ('snowflake-snowpark-python')
  HANDLER = 'run'
  EXECUTE AS OWNER
AS
$$
import re

ALLOWED = ("select", "with", "show", "describe", "desc", "explain")
HOME_DB = "EVENTINTEL_DEMO"

def strip_comments(stmt):
    text = re.sub(r"/\*.*?\*/", " ", stmt, flags=re.S)
    return re.sub(r"--[^\n]*", " ", text)

# db.schema.object, quoted or not. Matching left to right consumes EVENTINTEL_DEMO.RAW.X whole,
# so a schema called RAW is never mistaken for a database called RAW.
THREE = re.compile(r'(?:"([^"]+)"|([A-Za-z_][A-Za-z0-9_$]*))\s*\.\s*(?:"[^"]+"|[A-Za-z_][A-Za-z0-9_$]*)\s*\.\s*(?:"[^"]+"|[A-Za-z_][A-Za-z0-9_$]*)')
# SHOW ... IN SCHEMA db.schema, USE-less forms that take a two-part schema name.
SCHEMA_REF = re.compile(r'\bschema\s+(?:"([^"]+)"|([A-Za-z_][A-Za-z0-9_$]*))\s*\.\s*(?:"[^"]+"|[A-Za-z_][A-Za-z0-9_$]*)', re.I)

def other_database(session, stmt):
    """The account's PUBLIC role can see many unrelated databases. Keep this tool inside the EventIntel one.
    Layer 1 is syntax (cheap, covers SHOW/DESCRIBE). Layer 2 asks the compiler which tables a query reads."""
    text = strip_comments(stmt)
    if re.search(r"\b(?:in|from)\s+(?:database|account)\b", text, re.I) or re.match(r"(?is)^\s*show\s+databases\b", text):
        return "(account-wide listing)"
    for rx in (THREE, SCHEMA_REF):
        for m in rx.finditer(text):
            db = (m.group(1) or m.group(2) or "").upper()
            if db != HOME_DB:
                return db
    if re.match(r"(?is)^\s*(select|with)\b", text):
        plan = session.sql("EXPLAIN USING JSON " + stmt).collect()[0][0]
        for obj in re.findall(r'"objects"\s*:\s*\[([^\]]*)\]', plan):
            for name in re.findall(r'"([^"]+)"', obj):
                if "." in name and not name.upper().startswith(HOME_DB + "."):
                    return name.split(".")[0].upper()
    return None

def run(session, sql):
    stmt = (sql or "").strip().rstrip(";").strip()
    if not stmt or ";" in stmt:
        return {"error": "Send exactly one statement."}
    if stmt.split(None, 1)[0].lower() not in ALLOWED:
        return {"error": "Read-only: SELECT, WITH, SHOW, DESCRIBE or EXPLAIN only."}
    other = other_database(session, stmt)
    if other:
        return {"error": "This tool only reads the EventIntel database (EVENTINTEL_DEMO). It cannot look at " + other + "."}
    rows = session.sql(stmt).limit(200).collect() if re.match(r"(?is)^\s*(select|with)\b", stmt) else session.sql(stmt).collect()
    out = [{k: v for k, v in r.as_dict().items() if v not in (None, "")} for r in rows[:200]]
    return {"row_count": len(out), "rows": out}
$$;

USE ROLE ACCOUNTADMIN;
GRANT USAGE ON PROCEDURE EVENTINTEL_DEMO.RAW.RUN_SQL(STRING) TO ROLE EVENTINTEL_APP_ROLE;
GRANT USAGE ON SCHEMA EVENTINTEL_DEMO.RAW TO ROLE EVENTINTEL_APP_ROLE;

USE SCHEMA EVENTINTEL_DEMO.ANALYTICS;
CREATE OR REPLACE MCP SERVER EVENTINTEL_RAW_MCP FROM SPECIFICATION $$
tools:
  - title: "SQL over the EventIntel database"
    name: "sql_exec"
    type: "GENERIC"
    identifier: "EVENTINTEL_DEMO.RAW.RUN_SQL"
    description: "Run one read-only SQL statement against the EventIntel database (schema RAW) and get up to 200 rows back."
    config:
      type: "procedure"
      query_timeout: 120
      warehouse: "EVENTINTEL_WH"
      input_schema:
        type: "object"
        properties:
          sql:
            type: "string"
            description: "A single SELECT, WITH, SHOW, DESCRIBE or EXPLAIN statement."
        required: ["sql"]
$$;
GRANT USAGE ON MCP SERVER EVENTINTEL_DEMO.ANALYTICS.EVENTINTEL_RAW_MCP TO ROLE EVENTINTEL_APP_ROLE;
GRANT USAGE ON MCP SERVER EVENTINTEL_DEMO.ANALYTICS.EVENTINTEL_RAW_MCP TO ROLE EVENTINTEL_RAW_ROLE;
REVOKE CREATE PROCEDURE ON SCHEMA EVENTINTEL_DEMO.RAW FROM ROLE EVENTINTEL_RAW_ROLE;
