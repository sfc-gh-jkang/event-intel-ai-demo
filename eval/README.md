# Eval harness

All scripts run from any directory. They call the deployed app, so they measure the shipping stack.

1. `python3 seed/generate.py` writes `out/ANSWER_KEY.csv` (the known answers).
2. `eval/deployed.py` signs a key-pair session token. Set `VX_APP`, `VX_ACCOUNT`, `VX_USER` and `VX_KEY` (see `config.env.example`); there are no defaults.
3. Tab 1: `python3 eval/app_eval.py x 4 Q10,Q02,Q01,Q09,Q05,Q03,Q04,Q06,Q07 raw,governed --deployed` writes `eval/appresults_<time>.json` with every answer.
4. Tabs 4 and 5: `python3 eval/demo45_app.py 24 8` writes `eval/demo45_<time>.json`. Re-score saved files with `--rescore FILE...`.
Saved `demo45_*.json` files carry an `ok` flag from an earlier scorer; `--rescore` recomputes it with the current rule (views-only 0/16, VERA 16/16, no-rule 14/48, instructed 48/48 on the two saved files) and does not need any account settings.
5. After a re-measurement, update `app/lib/vx/config.ts` (and the source-file comments in it). A test checks that the group notes match the numbers.

Needs `requests`, `pyjwt` and `cryptography` (`uv run --with requests --with pyjwt --with cryptography python ...`).
