"""Run the production D1 statements against a fresh in-memory SQLite database."""
import json
from pathlib import Path
import sqlite3
import sys

db = sqlite3.connect(":memory:")
db.row_factory = sqlite3.Row
for sql in sorted((Path(__file__).resolve().parent / "drizzle").glob("*.sql")):
    db.executescript(sql.read_text(encoding="utf-8"))
for line in sys.stdin:
    answers = []
    try:
        with db:
            db.execute("BEGIN IMMEDIATE")
            for item in json.loads(line):
                query = db.execute(item["sql"], item["params"])
                answers.append({"results": [dict(row) for row in query.fetchall()]})
        print(json.dumps(answers), flush=True)
    except Exception as exc:
        print(json.dumps({"error": str(exc)}), flush=True)
