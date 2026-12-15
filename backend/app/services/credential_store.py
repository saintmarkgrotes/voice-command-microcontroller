"""Persistent password hashes and session versions; no plaintext credentials."""

import sqlite3
from contextlib import closing
from pathlib import Path


class CredentialStore:
    def __init__(self, path, users):
        Path(path).parent.mkdir(mode=0o700, parents=True, exist_ok=True)
        self._path = str(path)
        with closing(self._connect()) as db, db:
            Path(path).chmod(0o600)
            db.execute("""CREATE TABLE IF NOT EXISTS credentials (
                username TEXT PRIMARY KEY,
                password_hash TEXT NOT NULL,
                version INTEGER NOT NULL DEFAULT 0
            )""")
            # Environment users bootstrap new accounts; restarts must not undo changes.
            db.executemany(
                "INSERT OR IGNORE INTO credentials (username, password_hash) VALUES (?, ?)",
                [(name, user.password_hash) for name, user in users.items()],
            )

    def _connect(self):
        return sqlite3.connect(self._path, timeout=10)

    def get(self, username):
        with closing(self._connect()) as db:
            return db.execute(
                "SELECT password_hash, version FROM credentials WHERE username = ?",
                (username.lower(),),
            ).fetchone()

    def replace(self, username, version, password_hash):
        # Compare-and-swap prevents simultaneous changes from overwriting each other.
        with closing(self._connect()) as db, db:
            result = db.execute(
                "UPDATE credentials SET password_hash = ?, version = version + 1 "
                "WHERE username = ? AND version = ?",
                (password_hash, username.lower(), version),
            )
            return result.rowcount == 1
