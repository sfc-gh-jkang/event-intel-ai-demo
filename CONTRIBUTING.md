# Contributing

Issues and pull requests are welcome.

- Run the app tests before sending a change: `cd app && npm ci && npx vitest run && npx tsc --noEmit`.
- Python tests for the data generator: `python3 seed/test_generate.py`.
- Any number shown in the app must come from `app/lib/vx/config.ts` and trace to a saved file in `eval/`; `app/__tests__` enforces this. If you re-measure, update the saved file, the config and `docs/PRESENTER_GUIDE.md` together.
- Anything that connects to Snowflake must skip cleanly when no configuration is present.
- Do not commit account identifiers, user names, hostnames, key paths or screenshots that show them.

By contributing you agree your contribution is licensed under Apache-2.0.
