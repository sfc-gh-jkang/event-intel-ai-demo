import base64, hashlib, time, requests, jwt, os, sys, json
from cryptography.hazmat.primitives import serialization
"""Calls the deployed app with a key-pair session token instead of an interactive Snowsight login.
Set VX_APP (app URL), VX_ACCOUNT, VX_USER and VX_KEY (path to the private key) to point it elsewhere.
The user must be able to open the app (it is owned by EVENTINTEL_APP_ROLE; the user you set in VX_USER needs that access)."""
ACC=os.environ.get("VX_ACCOUNT","")
USER=os.environ.get("VX_USER","")
KEY=os.path.expanduser(os.environ.get("VX_KEY",""))
APP=os.environ.get("VX_APP","")
def hdr():
    if not (ACC and USER and KEY and APP): sys.exit("Set VX_APP, VX_ACCOUNT, VX_USER and VX_KEY (see config.env.example)")
    k=serialization.load_pem_private_key(open(KEY,"rb").read(),password=None)
    pub=k.public_key().public_bytes(serialization.Encoding.DER, serialization.PublicFormat.SubjectPublicKeyInfo)
    fp="SHA256:"+base64.b64encode(hashlib.sha256(pub).digest()).decode(); now=int(time.time()); q=f"{ACC}.{USER}"
    tok=jwt.encode({"iss":f"{q}.{fp}","sub":q,"iat":now,"exp":now+3000},k,algorithm="RS256")
    return {"Authorization":f"Bearer {tok}","X-Snowflake-Authorization-Token-Type":"KEYPAIR_JWT"}
def get(path, stream=False, timeout=60):
    return requests.get(APP+path, headers=hdr(), timeout=timeout, stream=stream)
def sse(path, timeout=240):
    ev=[]; r=get(path, stream=True, timeout=timeout); name=None
    for line in r.iter_lines(decode_unicode=True):
        if line.startswith("event:"): name=line[6:].strip()
        elif line.startswith("data:"): ev.append((name, json.loads(line[5:])))
    return ev
if __name__=="__main__":
    r=get("/api/vx/config"); print("config", r.status_code, len(r.text), r.text[:90].replace("\n"," "))
    r=get("/api/vx/enrich"); j=r.json() if r.ok else {}; print("enrich", r.status_code, j.get("templated"), j.get("messy"), "cost rows:", len(j.get("cost",[])), r.text[:120] if not r.ok else "")
