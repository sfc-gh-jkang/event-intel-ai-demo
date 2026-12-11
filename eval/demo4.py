# /// script
# dependencies = ["pyjwt", "cryptography", "requests"]
# ///
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import run_eval as r
Q = "How many active customers do we have?"
for p in ("naive", "governed"):
    for i in range(3):
        ans, calls, secs = r.run_question(p, Q)
        print(p, i, f"{secs:.0f}s |", ans.replace("\n", " ")[:260], flush=True)
