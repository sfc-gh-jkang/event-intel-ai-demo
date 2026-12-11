import csv, hashlib, importlib.util, sys
from pathlib import Path
spec = importlib.util.spec_from_file_location("gen", Path(__file__).parent / "generate.py")
gen = importlib.util.module_from_spec(spec); spec.loader.exec_module(gen)

def digest():
    return hashlib.md5(b"".join(p.read_bytes() for p in sorted(gen.OUT.glob("*.csv")))).hexdigest()

def rows(n):
    return list(csv.DictReader(open(gen.OUT / f"{n}.csv")))

def test_deterministic_and_traps():
    gen.main(); a = digest(); gen.main(); b = digest()
    assert a == b
    key = {r["QID"]: float(r["EXPECTED"]) for r in rows("ANSWER_KEY")}
    inv = rows("INVOICES")
    naive_fy26 = sum(float(x["AMOUNT"]) for x in inv if gen.fiscal_year(__import__("datetime").date.fromisoformat(x["INVOICE_DATE"])) == 2026)
    assert abs(naive_fy26 - key["Q01"]) > 1000          # T1/T2 change net revenue
    assert key["Q03"] < len(rows("ACCOUNTS"))            # T2 has test rows
    assert key["Q06"] < len(rows("EVENTS_LEGACY")) + key["Q06"] and len(rows("EVENTS_LEGACY")) > 0  # T3
    assert key["Q04"] != key["Q05"]                      # T5 definitions conflict
    assert key["Q01"] > 0 and key["Q02"] > 0 and key["Q02"] < key["Q01"]

if __name__ == "__main__":
    test_deterministic_and_traps(); print("PASS")
