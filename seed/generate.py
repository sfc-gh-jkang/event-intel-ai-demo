"""Synthetic EventIntel-like dataset. Stdlib only, seeded, deterministic.

Writes CSVs to ./out and an ANSWER_KEY.csv with expected results for eval.
Planted traps (each breaks naive raw SQL):
  T1 INVOICES.AMOUNT is gross; net = AMOUNT - DISCOUNT - REFUND, status PAID only
  T2 ACCOUNTS.IS_TEST = TRUE rows must be excluded
  T3 EVENTS_LEGACY is a stale duplicate of EVENTS (deprecated)
  T4 fiscal year starts Feb 1 (FY2026 = 2026-02-01..2027-01-31)
  T5 "active customer": Finance = paid invoice in last 12 months, Sales = any activity in last 90 days
  T6 COMPANIES holds several rows per real company (same name and domain, different COMPANY_ID); count and rank by DOMAIN
"""
import csv
import random
import sys
from datetime import date, timedelta
from pathlib import Path

SEED = 20261211
AS_OF = date(2026, 12, 10)
OUT = Path(__file__).resolve().parent.parent / "out"

CATEGORIES = ["Fintech", "Healthcare", "Cybersecurity", "AI & Data", "Marketing", "Supply Chain", "Climate", "HR Tech"]
CITIES = [("Las Vegas", "US"), ("San Francisco", "US"), ("New York", "US"), ("London", "UK"), ("Berlin", "DE"),
          ("Singapore", "SG"), ("Austin", "US"), ("Toronto", "CA"), ("Amsterdam", "NL"), ("Dubai", "AE")]
SECTORS = ["Software", "Banking", "Biotech", "Retail", "Logistics", "Energy", "Insurance", "Media"]
BANDS = ["1-50", "51-200", "201-1000", "1001-5000", "5000+"]
NAME_A = ["Apex", "Northwind", "Blue Harbor", "Quanta", "Helix", "Summit", "Lumen", "Orbit", "Cobalt", "Verge",
          "Atlas", "Nimbus", "Kestrel", "Ember", "Tidal", "Fathom", "Granite", "Zephyr", "Meridian", "Cascade"]
NAME_B = ["Systems", "Labs", "Group", "Partners", "Analytics", "Networks", "Holdings", "Technologies", "Health", "Capital"]
TOPICS = {
    "Fintech": ["real-time payments", "open banking", "fraud detection", "embedded finance"],
    "Healthcare": ["clinical AI", "patient engagement", "interoperability", "revenue cycle"],
    "Cybersecurity": ["zero trust", "SOC automation", "identity", "cloud posture"],
    "AI & Data": ["agentic analytics", "data governance", "LLM evaluation", "lakehouse"],
    "Marketing": ["account-based marketing", "attribution", "event ROI", "intent data"],
    "Supply Chain": ["demand sensing", "visibility", "last mile", "procurement"],
    "Climate": ["carbon accounting", "grid storage", "ESG reporting", "clean fuels"],
    "HR Tech": ["skills graph", "talent analytics", "payroll", "workforce planning"],
}
SENIORITY = ["C-level executives", "VPs and directors", "practitioners", "founders", "investors"]
SEG = ["Enterprise", "Mid-Market", "SMB"]
REPS = ["Dana Ortiz", "Marcus Lee", "Priya Nair", "Tom Becker", "Sofia Rossi"]
ACT = ["call", "email", "demo", "meeting"]


def d(n):
    return AS_OF - timedelta(days=n)


def fiscal_year(day):
    return day.year if day.month >= 2 else day.year - 1


def fiscal_quarter(day):
    m = (day.month - 2) % 12
    return m // 3 + 1


def write(name, header, rows):
    OUT.mkdir(exist_ok=True)
    with open(OUT / f"{name}.csv", "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(header)
        w.writerows(rows)


def main(n_companies=1200, n_events=900, n_accounts=400):
    rnd = random.Random(SEED)

    companies = []
    for i in range(1, n_companies + 1):
        name = f"{rnd.choice(NAME_A)} {rnd.choice(NAME_B)}"
        if rnd.random() < 0.25:
            name = f"{name} {i}"
        companies.append((i, name, f"{name.lower().replace(' ', '')}.com", rnd.choice(SECTORS),
                          rnd.choice(BANDS), rnd.choice(CITIES)[1]))
    write("COMPANIES", ["COMPANY_ID", "NAME", "DOMAIN", "INDUSTRY", "EMPLOYEE_BAND", "HQ_COUNTRY"], companies)

    events, sponsors, tiers = [], [], []
    for i in range(1, n_events + 1):
        cat = rnd.choice(CATEGORIES)
        city, country = rnd.choice(CITIES)
        start = AS_OF + timedelta(days=rnd.randint(-540, 365))
        topic = rnd.choice(TOPICS[cat])
        senior = rnd.choice(SENIORITY)
        n_spon = rnd.randint(2, 6)
        spon = rnd.sample(companies, n_spon)
        desc = (f"{rnd.choice(NAME_A)} {cat} Summit {start.year}. A {rnd.randint(1, 3)}-day gathering in {city} on "
                f"{topic}, aimed at {senior}. Sponsored by {', '.join(s[1] for s in spon[:3])}.")
        events.append((i, f"{cat} Summit {city} {start.year} #{i}", desc, cat, city, country,
                       start, start + timedelta(days=rnd.randint(1, 3)), rnd.choice(["scrape", "partner", "manual"]),
                       "UPCOMING" if start > AS_OF else "PAST"))
        for s in spon:
            sponsors.append((i, s[0], rnd.choice(["Gold", "Silver", "Bronze"])))
        base = rnd.choice([199, 349, 499, 799])
        for t, mult in (("General", 1.0), ("VIP", 2.2), ("Exhibitor", 3.5)):
            tiers.append((i, t, round(base * mult, 2)))
    write("EVENTS", ["EVENT_ID", "NAME", "DESCRIPTION", "CATEGORY", "CITY", "COUNTRY", "START_DATE", "END_DATE", "SOURCE", "STATUS"], events)
    write("EVENT_SPONSORS", ["EVENT_ID", "COMPANY_ID", "TIER"], sponsors)
    write("TICKET_TIERS", ["EVENT_ID", "TIER", "PRICE_USD"], tiers)

    stale = [e for e in events if rnd.random() < 0.6]
    stale = [(e[0], e[1], e[2][:60], e[3], e[4], e[5], e[6], e[7], e[8], "UPCOMING") for e in stale]
    write("EVENTS_LEGACY", ["EVENT_ID", "NAME", "DESCRIPTION", "CATEGORY", "CITY", "COUNTRY", "START_DATE", "END_DATE", "SOURCE", "STATUS"], stale)

    accounts, invoices, activity, tickets = [], [], [], []
    inv_id = act_id = tk_id = 0
    for i in range(1, n_accounts + 1):
        is_test = i % 40 == 0
        seg = rnd.choices(SEG, weights=[2, 4, 6])[0]
        signup = d(rnd.randint(30, 1100))
        cohort = rnd.choices(["healthy", "atrisk", "churned"], weights=[5, 3, 2])[0]
        accounts.append((i, f"{rnd.choice(NAME_A)} {rnd.choice(NAME_B)} {i}", seg, is_test, signup, cohort))
        price = {"Enterprise": 24000, "Mid-Market": 9000, "SMB": 2400}[seg]
        cur = signup
        while cur < AS_OF:
            if cohort == "churned" and (AS_OF - cur).days < 400:
                break
            gross = round(price * rnd.uniform(0.85, 1.15), 2)
            disc = round(gross * rnd.choice([0, 0, 0.05, 0.1, 0.15]), 2)
            ref = round(gross * 0.5, 2) if rnd.random() < 0.04 else 0.0
            status = "VOID" if rnd.random() < 0.03 else "PAID"
            if is_test:
                status = "TEST"
            inv_id += 1
            invoices.append((inv_id, i, cur, gross, disc, ref, status))
            cur += timedelta(days=365)
        window = 400 if cohort == "healthy" else 120 if cohort == "atrisk" else 900
        for _ in range(rnd.randint(3, 30) if cohort != "churned" else rnd.randint(0, 6)):
            act_id += 1
            ago = rnd.randint(0 if cohort == "healthy" else 100 if cohort == "atrisk" else 400, window)
            activity.append((act_id, i, rnd.choice(REPS), rnd.choice(ACT), d(ago)))
        if cohort == "atrisk" or rnd.random() < 0.2:
            for _ in range(rnd.randint(1, 8)):
                tk_id += 1
                tickets.append((tk_id, i, d(rnd.randint(0, 200)), rnd.choice(["billing", "data quality", "access", "how-to"]),
                                rnd.choice(["open", "closed", "closed"])))
    write("ACCOUNTS", ["ACCOUNT_ID", "NAME", "SEGMENT", "IS_TEST", "SIGNUP_DATE"], [a[:5] for a in accounts])
    write("INVOICES", ["INVOICE_ID", "ACCOUNT_ID", "INVOICE_DATE", "AMOUNT", "DISCOUNT", "REFUND", "STATUS"], invoices)
    write("SALES_ACTIVITY", ["ACTIVITY_ID", "ACCOUNT_ID", "REP", "ACTIVITY_TYPE", "ACTIVITY_DATE"], activity)
    write("SUPPORT_TICKETS", ["TICKET_ID", "ACCOUNT_ID", "OPENED_DATE", "CATEGORY", "STATUS"], tickets)

    # ---- answer key (computed from the same in-memory rows) ----
    test_ids = {a[0] for a in accounts if a[3]}
    paid = [x for x in invoices if x[6] == "PAID" and x[1] not in test_ids]
    net = lambda x: round(x[3] - x[4] - x[5], 2)
    fy26 = [x for x in paid if fiscal_year(x[2]) == 2026]
    q3_26 = [x for x in fy26 if fiscal_quarter(x[2]) == 3]
    fin_active = {x[1] for x in paid if (AS_OF - x[2]).days <= 365}
    sales_active = {x[1] for x in activity if (AS_OF - x[4]).days <= 90 and x[1] not in test_ids}
    upcoming = [e for e in events if e[9] == "UPCOMING"]
    upcoming_ai = [e for e in upcoming if e[3] == "AI & Data"]
    by_dom = {c[0]: c[2] for c in companies}
    spon_events = {}
    for ev_id, comp_id, _tier in sponsors:
        spon_events.setdefault(by_dom[comp_id], set()).add(ev_id)
    top_dom = min(spon_events, key=lambda d: (-len(spon_events[d]), d))
    top_name = next(c[1] for c in companies if c[2] == top_dom)
    key = [
        ("Q01", "What was net revenue in fiscal year 2026?", round(sum(net(x) for x in fy26), 2), "T1,T2,T4"),
        ("Q02", "What was net revenue in fiscal Q3 of FY2026?", round(sum(net(x) for x in q3_26), 2), "T1,T2,T4"),
        ("Q03", "How many customers do we have?", len(accounts) - len(test_ids), "T2"),
        ("Q04", "How many active customers do we have by the Finance definition (paid invoice in the last 12 months)?", len(fin_active), "T5"),
        ("Q05", "How many active customers do we have by the Sales definition (any sales activity in the last 90 days)?", len(sales_active), "T5"),
        ("Q06", "How many upcoming events are there?", len(upcoming), "T3"),
        ("Q07", "How many upcoming AI & Data events are there?", len(upcoming_ai), "T3"),
        ("Q09", "How many Enterprise customers do we have?", sum(1 for a in accounts if a[2] == "Enterprise" and not a[3]), "T2"),
        ("Q10", "How many open support tickets do we have?", sum(1 for t in tickets if t[4] == "open" and t[1] not in test_ids), "T2"),
        ("Q11", "How many different companies sponsor events?", len(spon_events), "T6"),
        ("Q12", "How many events does the company that sponsors the most events sponsor?", len(spon_events[top_dom]), "T6"),
    ]
    write("ANSWER_KEY", ["QID", "QUESTION", "EXPECTED", "TRAPS"], key)
    print(f"companies={len(companies)} events={len(events)} accounts={len(accounts)} invoices={len(invoices)} "
          f"activity={len(activity)} tickets={len(tickets)}")
    for k in key:
        print(k)


if __name__ == "__main__":
    main(*(int(a) for a in sys.argv[1:]))
