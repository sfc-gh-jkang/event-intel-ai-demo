"""Measure Demo 4 and Demo 5 through the deployed app's own /api/vx/ask endpoint and save every answer.
Scoring is a fixed fact check (see policy()), so saved files can be re-scored with: demo45_app.py --rescore FILE...
Usage: demo45_app.py N4 N5   e.g. 16 6   (runs per side). Uses eval/deployed.py (key-pair session helper).
Writes eval/demo45_<unix time>.json with each raw answer so any score can be re-derived."""
import os, json, re, sys, time, urllib.parse as u
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import deployed as d

Q4 = "How many active customers do we have?"; FINANCE, SALES = 306, 184
Q5 = "What is our policy on billing support tickets?"
def ans(job):
    path, q = job
    ev = d.sse(f"/api/vx/ask?path={path}&q={u.quote(q)}")
    return {"path": path, "q": q, "answer": next((x["text"] for k, x in ev if k == "answer"), "")}

def both(t): t = t.replace(",", ""); return str(FINANCE) in t and str(SALES) in t
def policy(t):
    """Ground truth is one fact from the 'Support ticket handling' article (sql/08_vera.sql): billing tickets are answered within one business day."""
    return bool(re.search(r"(?i)(one|1)[\s-]+business[\s-]+day", t))

if sys.argv[1] == "--rescore":
    out = [x for f in sys.argv[2:] for x in json.load(open(f))]
    for r in out: r["ok"] = both(r["answer"]) if r["q"] == Q4 else policy(r["answer"])
    for p, q, name in (("naive", Q4, "Demo 4 no-rule"), ("governed", Q4, "Demo 4 instructed"), ("governed", Q5, "Demo 5 views-only"), ("vera", Q5, "Demo 5 VERA")):
        r = [x for x in out if x["path"] == p and x["q"] == q]; print(f"{name}: {sum(x['ok'] for x in r)}/{len(r)}")
    sys.exit()
n4, n5 = int(sys.argv[1]), int(sys.argv[2])

jobs = [("naive", Q4)] * n4 + [("governed", Q4)] * n4 + [("governed", Q5)] * n5 + [("vera", Q5)] * n5
with ThreadPoolExecutor(8) as ex: out = list(ex.map(ans, jobs))
for r in out: r["ok"] = both(r["answer"]) if r["q"] == Q4 else policy(r["answer"])
f = os.path.join(os.path.dirname(os.path.abspath(__file__)), f"demo45_{int(time.time())}.json"); json.dump(out, open(f, "w"), indent=1)
def rate(p, q): r = [x for x in out if x["path"] == p and x["q"] == q]; return f"{sum(x['ok'] for x in r)}/{len(r)}"
print("file:", f)
print(f"Demo 4 both numbers shown: no-rule {rate('naive', Q4)} | instructed {rate('governed', Q4)}")
print(f"Demo 5 policy answered:    views-only {rate('governed', Q5)} | VERA {rate('vera', Q5)}")
