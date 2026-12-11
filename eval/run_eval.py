# /// script
# dependencies = ["pyjwt", "cryptography", "requests"]
# ///
"""Same Claude model, same questions, two MCP paths. Scores against RAW.ANSWER_KEY."""
import csv, json, re, sys, time
from pathlib import Path
import requests
sys.path.insert(0, str(Path(__file__).parent))
import mcp_client as m

MODEL = "claude-sonnet-5"
PATHS = {"raw": ("EVENTINTEL_RAW_USER", "EVENTINTEL_RAW_MCP"), "governed": ("EVENTINTEL_GOVERNED_USER", "EVENTINTEL_AGENT_MCP"),
         "naive": ("EVENTINTEL_GOVERNED_USER", "EVENTINTEL_NAIVE_MCP"),
         "vera": ("EVENTINTEL_GOVERNED_USER", "EVENTINTEL_VERA_MCP")}
SYSTEM = ("You are a business analyst assistant for EventIntel, an event-intelligence company. Use the provided tools to answer. "
          "Today is 2026-12-10. EventIntel data lives in the EVENTINTEL_DEMO database. Reply with the exact number first (no rounding, no abbreviations like $1.9M), then one short sentence on what you used.")
KEY = {r["QID"]: r for r in csv.DictReader(open(Path(__file__).parent.parent / "out" / "ANSWER_KEY.csv"))}
CHAT = f"https://{m.HOST}/api/v2/cortex/v1/chat/completions"


def chat(msgs, tools):
    h = {"Authorization": f"Bearer {m._jwt('EVENTINTEL_GOVERNED_USER')}", "X-Snowflake-Authorization-Token-Type": "KEYPAIR_JWT", "Content-Type": "application/json"}
    for attempt in range(3):
        r = requests.post(CHAT, headers=h, timeout=300, json={"model": MODEL, "messages": msgs, "tools": tools, "parallel_tool_calls": False, "max_completion_tokens": 1500})
        if r.status_code == 200:
            return r.json()["choices"][0]["message"]
        print('CHAT', r.status_code, r.text[:200], [(x['role'], len(x.get('tool_calls') or []), x.get('tool_call_id','')[-6:]) for x in msgs[1:]], flush=True)
        time.sleep(3)
    r.raise_for_status()


def run_question(path, q, emit=lambda k, d: None):
    user, server = PATHS[path]
    c = m.Mcp(user, server)
    tools = [{"type": "function", "function": {"name": t["name"], "description": t.get("description", ""), "parameters": t.get("inputSchema", {"type": "object"})}}
             for t in c.tools() if t["name"] in ("sql_exec", "eventintel_business_data", "eventintel_naive", "eventintel_vera")]
    msgs = [{"role": "system", "content": SYSTEM}, {"role": "user", "content": q}]
    t0, calls = time.time(), []
    for _ in range(15):
        msg = chat(msgs, tools)
        clean = {"role": "assistant", "content": msg.get("content") or ""}
        if msg.get("tool_calls"):
            clean["tool_calls"] = [{"id": t["id"], "type": "function", "function": t["function"]} for t in msg["tool_calls"][:1]]
        msgs.append(clean)
        if not msg.get("tool_calls"):
            emit("answer", {"text": msg.get("content") or ""})
            return msg.get("content") or "", calls, time.time() - t0
        for tc in msg["tool_calls"][:1]:
            args = json.loads(tc["function"]["arguments"] or "{}")
            emit("tool", {"name": tc["function"]["name"], "args": args})
            try:
                res = c.call(tc["function"]["name"], args)
                out = json.dumps(res.get("result", res))[:6000]
            except Exception as e:
                out = f"ERROR {e}"
            calls.append({"tool": tc["function"]["name"], "args": args})
            emit("result", {"name": tc["function"]["name"], "text": out[:400]})
            msgs.append({"role": "tool", "tool_call_id": tc["id"], "content": out})
    emit("answer", {"text": f"No answer after {len(calls)} queries (step limit reached)."})
    return "(no final answer)", calls, time.time() - t0


def nums(text):
    return [float(x.replace(",", "")) for x in re.findall(r"\d[\d,]*\.?\d*", text) if x.replace(",", "").replace(".", "", 1).isdigit()]


def score(expected, text):
    e = float(expected)
    tol = 0.5 if e == int(e) else 1.0
    return any(abs(n - e) <= tol for n in nums(text))


if __name__ == "__main__":
    qids = sys.argv[1].split(",") if len(sys.argv) > 1 else list(KEY)
    paths = sys.argv[2].split(",") if len(sys.argv) > 2 else ["raw", "governed"]
    rows = []
    for qid in qids:
        for p in paths:
            ans, calls, secs = run_question(p, KEY[qid]["QUESTION"])
            ok = score(KEY[qid]["EXPECTED"], ans)
            rows.append({"qid": qid, "path": p, "ok": ok, "secs": round(secs, 1), "expected": KEY[qid]["EXPECTED"], "traps": KEY[qid]["TRAPS"],
                         "answer": ans.replace("\n", " ")[:300], "calls": json.dumps(calls)[:1500]})
            print(qid, p, "PASS" if ok else "FAIL", f"{secs:.1f}s", "|", ans.replace("\n", " ")[:110], flush=True)
    out = Path(__file__).parent / f"results_{int(time.time())}.json"
    out.write_text(json.dumps(rows, indent=1))
    for p in paths:
        r = [x for x in rows if x["path"] == p]
        print(p, f"{sum(x['ok'] for x in r)}/{len(r)} correct, mean {sum(x['secs'] for x in r)/len(r):.1f}s")
