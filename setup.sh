#!/bin/bash
# One-command install of the demo data and Snowflake objects. Does not deploy the app (see app/README.md).
#   SNOW_CONNECTION=<conn> DEMO_USER=<your user> ./setup.sh
set -e
cd "$(dirname "$0")"
: "${SNOW_CONNECTION:?set SNOW_CONNECTION to a snow CLI connection name with ACCOUNTADMIN}"
: "${DEMO_USER:?set DEMO_USER to your Snowflake user name}"
command -v snow >/dev/null || { echo "Install the Snowflake CLI (snow) first"; exit 1; }
command -v python3 >/dev/null || { echo "python3 is required"; exit 1; }
cat <<MSG
This creates database EVENTINTEL_DEMO, three XSMALL warehouses (auto-suspend 60 s), roles, agents, MCP servers,
two Cortex Search services, a dynamic table and two ML Forecast models, and runs AI Functions over about 180 events
and 175 sponsor names. It bills credits on connection "$SNOW_CONNECTION"; the AI Functions step is about 0.3 credits
in the measurement behind the app's cost card. Remove everything with ./teardown.sh.
MSG
read -r -p "Continue? [y/N] " a; [ "$a" = y ] || exit 1
./load.sh
RUN_ENRICHMENT=1 SPONSOR_MATCH=1 ./deploy_objects.sh
echo "Objects installed. Deploy the app from app/ (see app/README.md)."
