#!/usr/bin/env python3
"""Dependency-free behavioral smoke test for AASA's active-card invariant.

This uses SQLite's partial unique index syntax to validate the intended
business rule locally. It is NOT a PostgreSQL/Supabase integration test and
does NOT prove concurrent RPC behavior. That still requires a PostgreSQL
test database or two-session integration test.
"""
import sqlite3


def main() -> None:
    db = sqlite3.connect(":memory:")
    db.execute("""
        CREATE TABLE aasa_member_cards (
            id TEXT PRIMARY KEY,
            member_id TEXT NOT NULL,
            card_number TEXT NOT NULL UNIQUE,
            qr_token TEXT NOT NULL UNIQUE,
            status TEXT NOT NULL
                CHECK (status IN ('active', 'revoked', 'expired'))
        )
    """)
    db.execute("""
        CREATE UNIQUE INDEX aasa_member_cards_one_active_per_member_uidx
        ON aasa_member_cards(member_id)
        WHERE status = 'active'
    """)

    def issue(card_id: str, member_id: str, status: str = "active") -> None:
        db.execute(
            """INSERT INTO aasa_member_cards
               (id, member_id, card_number, qr_token, status)
               VALUES (?, ?, ?, ?, ?)""",
            (card_id, member_id, f"CARD-{card_id}", f"TOKEN-{card_id}", status),
        )

    checks = []
    issue("1", "member-A")
    checks.append(("first active card accepted",
                   db.execute("SELECT count(*) FROM aasa_member_cards "
                              "WHERE member_id='member-A' AND status='active'")
                   .fetchone()[0] == 1))

    try:
        issue("2", "member-A")
        checks.append(("second active card rejected", False))
    except sqlite3.IntegrityError:
        checks.append(("second active card rejected", True))

    db.execute("UPDATE aasa_member_cards SET status='revoked' WHERE id='1'")
    issue("3", "member-A")
    checks.append(("reissue after revoke preserves history",
                   db.execute("SELECT count(*) FROM aasa_member_cards "
                              "WHERE member_id='member-A'").fetchone()[0] == 2
                   and db.execute("SELECT count(*) FROM aasa_member_cards "
                                  "WHERE member_id='member-A' AND status='active'")
                   .fetchone()[0] == 1))

    issue("4", "member-B", "expired")
    issue("5", "member-B")
    checks.append(("expired history does not block active card",
                   db.execute("SELECT count(*) FROM aasa_member_cards "
                              "WHERE member_id='member-B'").fetchone()[0] == 2))

    for label, passed in checks:
        print(f"{'PASS' if passed else 'FAIL'}: {label}")
    print(f"{sum(p for _, p in checks)}/{len(checks)} checks passed")
    if not all(p for _, p in checks):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
