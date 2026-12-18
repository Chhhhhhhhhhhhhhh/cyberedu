"""Compare two parameterized filters in an in-memory SQLite database."""

import sqlite3
from contextlib import closing


BOOKS = (
    ("Field Notes", "network", 0),
    ("Packet Basics", "network", 1),
    ("Reader's Guide", "security", 1),
)
CASES = (
    ("category or title", "network", "Reader's Guide",
     ["Field Notes", "Packet Basics", "Reader's Guide"], ["Packet Basics", "Reader's Guide"]),
    ("quote in title", "other", "Reader's Guide", ["Reader's Guide"], ["Reader's Guide"]),
    ("no matches", "other", "Missing Book", [], []),
)
FILTERS = {
    False: "SELECT title FROM books WHERE category = ? OR title = ? AND in_stock = 1",
    True: "SELECT title FROM books WHERE (category = ? OR title = ?) AND in_stock = 1",
}


def make_database():
    db = sqlite3.connect(":memory:")
    db.execute("CREATE TABLE books (title TEXT PRIMARY KEY, category TEXT NOT NULL, in_stock INTEGER NOT NULL)")
    db.executemany("INSERT INTO books VALUES (?, ?, ?)", BOOKS)
    db.execute("PRAGMA query_only = ON")
    return db


def filter_titles(db, category, title, grouped):
    return sorted(row[0] for row in db.execute(FILTERS[grouped], (category, title)))


def main():
    with closing(make_database()) as db:
        for label, category, title, expected_default, expected_grouped in CASES:
            default = filter_titles(db, category, title, grouped=False)
            grouped = filter_titles(db, category, title, grouped=True)
            assert (default, grouped) == (expected_default, expected_grouped), label
            print(f"{label}: default={default} | grouped={grouped}")


if __name__ == "__main__":
    main()
