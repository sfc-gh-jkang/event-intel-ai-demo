# /// script
# dependencies = ["pyjwt", "cryptography", "requests"]
# ///
import json, sys, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import run_eval as r

D4 = [("naive", "How many active customers do we have?")] * 8 + [("governed", "How many active customers do we have?")] * 8
D5Q = [("Is the legacy events table safe to use for reporting?", ["deprecated"]),
       ("What is our policy on billing support tickets?", ["one business day"]),
       ("When does our fiscal year start?", ["february 1", "feb 1"]),
       ("Why do Finance and Sales report different active customer numbers?", ["differ on purpose", "on purpose", "intentionally"])]
D5 = [(p, q, m) for q, m in D5Q for p in ("governed", "vera") for _ in range(3)]

def one4(j):
    p, q = j
    ans, calls, secs = r.run_question(p, q)
    a = ans.replace(",", "")
    return {"p": p, "both": ("306" in a and "184" in a), "first": ("306" if a.find("306") < a.find("184") or "184" not in a else "184"), "ans": ans[:160].replace("\n", " ")}

def one5(j):
    p, q, m = j
    ans, calls, secs = r.run_question(p, q)
    return {"p": p, "q": q, "hit": any(x in ans.lower() for x in m), "ans": ans[:140].replace("\n", " ")}

mode = sys.argv[1]
with ThreadPoolExecutor(8) as ex:
    if mode == "d4":
        rows = list(ex.map(one4, D4))
        for p in ("naive", "governed"):
            rr = [x for x in rows if x["p"] == p]
            print(p, f"both numbers shown {sum(x['both'] for x in rr)}/{len(rr)}; headline=306 first in {sum(x['first']=='306' for x in rr)}/{len(rr)}")
    else:
        rows = list(ex.map(one5, D5))
        for q, _ in D5Q:
            line = q[:62].ljust(62)
            for p in ("governed", "vera"):
                rr = [x for x in rows if x["q"] == q and x["p"] == p]
                line += f" | {p} {sum(x['hit'] for x in rr)}/{len(rr)}"
            print(line)
Path(__file__).parent.joinpath(f"contrast_{mode}.json").write_text(json.dumps(rows, indent=1))
