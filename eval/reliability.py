# /// script
# dependencies = ["pyjwt", "cryptography", "requests"]
# ///
"""Repeat questions N times per path in parallel; report pass rate. Usage: reliability.py N Q01,Q02 raw,governed"""
import json, sys, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import run_eval as r

N = int(sys.argv[1]); qids = sys.argv[2].split(","); paths = sys.argv[3].split(",")
jobs = [(q, p, i) for q in qids for p in paths for i in range(N)]

def one(j):
    q, p, i = j
    try:
        ans, calls, secs = r.run_question(p, r.KEY[q]["QUESTION"])
        return {"qid": q, "path": p, "ok": r.score(r.KEY[q]["EXPECTED"], ans), "secs": round(secs, 1), "answer": ans.replace("\n", " ")[:200], "calls": json.dumps(calls)[:1200]}
    except Exception as e:
        return {"qid": q, "path": p, "ok": False, "secs": 0, "answer": "ERR " + str(e)[:100], "calls": ""}

with ThreadPoolExecutor(8) as ex:
    rows = list(ex.map(one, jobs))
out = Path(__file__).parent / f"results_{int(time.time())}.json"
out.write_text(json.dumps(rows, indent=1))
for q in qids:
    line = f"{q} {r.KEY[q]['QUESTION'][:60]:60s}"
    for p in paths:
        rr = [x for x in rows if x["qid"] == q and x["path"] == p]
        line += f" | {p} {sum(x['ok'] for x in rr)}/{len(rr)} {sum(x['secs'] for x in rr)/len(rr):.0f}s"
    print(line)
