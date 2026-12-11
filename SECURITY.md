# Security

This is a demonstration project that uses synthetic data. Do not run it in an account that holds production data without reviewing `sql/12_raw_tool.sql` (the raw-SQL tool guard) and the roles in `sql/03_agent_mcp.sql` and `sql/10_app_role.sql`.

To report a vulnerability, email the owner listed in the README. Do not open a public issue for it.

No credentials are stored in this repository. Key files, `config.env` and `.env*` are gitignored. If you find a committed secret, report it privately.
