# /// script
# dependencies = ["pyjwt", "cryptography", "requests"]
# ///
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import run_eval as r
QS = [
 ("When does our fiscal year start, and what was net revenue in FY2026 so far?", ["1,958,802", "February 1", "Feb"]),
 ("How many upcoming AI & Data events are there, and what should we do to prepare for one?", ["43", "sponsor"]),
 ("What is our policy on billing support tickets, and how many open support tickets do we have?", ["256", "one business day"]),
 ("Is the legacy events table safe to use for reporting?", ["deprecated", "legacy"]),
]
for q, must in QS:
    ans, calls, secs = r.run_question("vera", q)
    hit = [m for m in must if m.lower() in ans.lower()]
    print(f"{len(hit)}/{len(must)} {secs:.0f}s | {q}\n   -> {ans.replace(chr(10), ' ')[:330]}", flush=True)
