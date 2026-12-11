# /// script
# dependencies = ["pyjwt", "cryptography", "requests"]
# ///
import base64, hashlib, time, json, os
import jwt, requests
from cryptography.hazmat.primitives import serialization

ACCOUNT = os.environ["VX_ACCOUNT"]  # ORG-ACCOUNT
HOST = os.environ.get("VX_HOST", ACCOUNT.lower().replace("_", "-") + ".snowflakecomputing.com")
KEY = os.path.expanduser(os.environ["VX_KEY"])


def _jwt(user):
    k = serialization.load_pem_private_key(open(KEY, "rb").read(), password=None)
    pub = k.public_key().public_bytes(serialization.Encoding.DER, serialization.PublicFormat.SubjectPublicKeyInfo)
    fp = "SHA256:" + base64.b64encode(hashlib.sha256(pub).digest()).decode()
    now = int(time.time())
    q = f"{ACCOUNT}.{user}"
    return jwt.encode({"iss": f"{q}.{fp}", "sub": q, "iat": now, "exp": now + 3000}, k, algorithm="RS256")


class Mcp:
    def __init__(self, user, server):
        self.url = f"https://{HOST}/api/v2/databases/EVENTINTEL_DEMO/schemas/ANALYTICS/mcp-servers/{server}"
        self.h = {"Authorization": f"Bearer {_jwt(user)}", "X-Snowflake-Authorization-Token-Type": "KEYPAIR_JWT",
                  "Content-Type": "application/json", "Accept": "application/json, text/event-stream"}
        self.n = 0

    def rpc(self, method, params=None, timeout=300):
        self.n += 1
        r = requests.post(self.url, headers=self.h, timeout=timeout,
                          json={"jsonrpc": "2.0", "id": self.n, "method": method, "params": params or {}})
        r.raise_for_status()
        txt = r.text
        if txt.startswith("event:") or "\ndata:" in txt or txt.startswith("data:"):
            datas = [l[5:].strip() for l in txt.splitlines() if l.startswith("data:")]
            msgs = [json.loads(x) for x in datas if x]
            msgs = [m for m in msgs if m.get("id") == self.n] or msgs
            return msgs[-1]
        return r.json()

    def tools(self):
        self.rpc("initialize", {"protocolVersion": "2025-06-18", "capabilities": {}, "clientInfo": {"name": "demo", "version": "1"}})
        return self.rpc("tools/list")["result"]["tools"]

    def call(self, name, args):
        return self.rpc("tools/call", {"name": name, "arguments": args})


if __name__ == "__main__":
    for u, s in (("EVENTINTEL_GOVERNED_USER", "EVENTINTEL_AGENT_MCP"), ("EVENTINTEL_RAW_USER", "EVENTINTEL_RAW_MCP")):
        print(s, [t["name"] for t in Mcp(u, s).tools()])
