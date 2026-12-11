#!/bin/bash
# Applies the SQL object files in dependency order. Run after load.sh. Safe to rerun.
#   SNOW_CONNECTION   snow CLI connection name (needs ACCOUNTADMIN)
#   DEMO_USER         Snowflake user that receives the demo roles
#   RUN_ENRICHMENT=1  also run sql/06_enrichment.sql (AI Functions over every event: uses credits, accuracy figures can shift)
#   SPONSOR_MATCH=1   also run sql/14_sponsor_match.sql (AI Functions over sponsor text: uses credits)
# Recreating an agent or the dynamic table drops its grants, so 10_app_role.sql always runs last.
# Never run sql/06_enrichment.sql by itself for the same reason.
set -e
cd "$(dirname "$0")"
CONN="${SNOW_CONNECTION:?set SNOW_CONNECTION to a snow CLI connection name}"
DEMO_USER="${DEMO_USER:?set DEMO_USER to the Snowflake user that should get the demo roles}"
S="env -i HOME=$HOME PATH=$PATH snow sql -c $CONN"
FILES="02_semantic 03_agent_mcp 05_grants"
[ -n "$RUN_ENRICHMENT" ] && FILES="$FILES 06_enrichment"
FILES="$FILES 07_demo4_naive 08_vera 12_raw_tool 13_search_forecast"
[ -n "$SPONSOR_MATCH" ] && FILES="$FILES 14_sponsor_match"
FILES="$FILES 10_app_role"
for f in $FILES; do
  echo "== sql/$f.sql"
  sed "s/__DEMO_USER__/$DEMO_USER/g" "sql/$f.sql" > "/tmp/eventintel_$f.sql"
  out=$($S -f "/tmp/eventintel_$f.sql" 2>&1) || { echo "$out" | tail -5; exit 1; }
  if echo "$out" | grep -iE "SQL compilation error|does not exist|Insufficient privileges|syntax error"; then exit 1; fi
done
echo "done"
