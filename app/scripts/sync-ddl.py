import json, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
ddl = (root.parent / "sql" / "06_enrichment.sql").read_text()
body = ddl[ddl.index("CREATE OR REPLACE DYNAMIC TABLE"):].split("UNION ALL")[0].strip()
(root / "lib" / "vx" / "ddl.generated.ts").write_text("// Generated from ../sql/06_enrichment.sql by scripts/sync-ddl.py. Do not edit by hand.\nexport const ENRICH_DDL = " + json.dumps(body) + ";\n")
