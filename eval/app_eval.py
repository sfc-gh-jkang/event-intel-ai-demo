"""Measure pass rates through the app's own /api/vx/ask endpoint (local or deployed), so numbers on screen come from the shipping stack.
Usage: app_eval.py BASE_URL N Q01,Q02 raw,governed   (BASE_URL http://localhost:3100 or the deployed URL with --deployed)"""
import os, json, sys, time, urllib.parse as u
from concurrent.futures import ThreadPoolExecutor
import requests
base, n, qids, paths = sys.argv[1], int(sys.argv[2]), sys.argv[3].split(","), sys.argv[4].split(",")
hdr = {}
if "--deployed" in sys.argv:
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import deployed as d; hdr = None
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KEY_CSV = os.path.join(ROOT, "out", "ANSWER_KEY.csv")  # run seed/generate.py first if this is missing
import csv
rows = {r["QID"]: r for r in csv.DictReader(open(KEY_CSV))}
def one(job):
    qid, path, i = job
    q = rows[qid]["QUESTION"]
    url = f"/api/vx/ask?path={path}&qid={qid}&q={u.quote(q)}"
    ev = d.sse(url) if hdr is None else _sse(base + url)
    done = next((x for k, x in ev if k == "done"), None); err = next((x for k, x in ev if k == "error"), None)
    ans = next((x["text"] for k, x in ev if k == "answer"), "")
    return {"qid": qid, "path": path, "ok": bool(done and done["verdict"] and done["verdict"]["ok"]), "secs": (done or {}).get("secs"), "steps": (done or {}).get("steps"), "err": err, "answer": ans[:120].replace("\n", " ")}
def _sse(url):
    ev, name = [], None
    for line in requests.get(url, stream=True, timeout=300).iter_lines(decode_unicode=True):
        if line.startswith("event:"): name = line[6:].strip()
        elif line.startswith("data:"): ev.append((name, json.loads(line[5:])))
    return ev
jobs = [(q, p, i) for q in qids for p in paths for i in range(n)]
with ThreadPoolExecutor(6) as ex: out = list(ex.map(one, jobs))
json.dump(out, open(os.path.join(ROOT, "eval", f"appresults_{int(time.time())}.json"), "w"), indent=1)
for q in qids:
    line = f"{q} {rows[q]['QUESTION'][:52]:52s}"
    for p in paths:
        r = [x for x in out if x["qid"] == q and x["path"] == p]
        line += f" | {p} {sum(x['ok'] for x in r)}/{len(r)}"
        if any(x["err"] for x in r): line += f" (errors {sum(bool(x['err']) for x in r)})"
    print(line)
