"""SQLite persistence for inventory, requests, checkouts, and audit logs."""
import json
import sqlite3
from pathlib import Path
from typing import Dict

from backend.config import Config


class LocalStorageService:
    def __init__(self):
        self.mode = "sqlite"
        self.status_message = "SQLite Database (Active)"
        self._local_path: Path = Config.LOCAL_DB_PATH
        self._legacy_json_path: Path = Config.LEGACY_JSON_PATH
        self._local_path.parent.mkdir(parents=True, exist_ok=True)
        self._initialize_database()

    def _connect(self):
        connection = sqlite3.connect(self._local_path)
        connection.row_factory = sqlite3.Row
        return connection

    def _initialize_database(self):
        with self._connect() as connection:
            connection.executescript(
                """
                CREATE TABLE IF NOT EXISTS inventory (
                    code TEXT PRIMARY KEY,
                    payload TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS request_queue (
                    request_id TEXT PRIMARY KEY,
                    queue_seq INTEGER NOT NULL,
                    payload TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS active_checkouts (
                    request_id TEXT PRIMARY KEY,
                    payload TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS borrow_logs (
                    log_id TEXT PRIMARY KEY,
                    seq INTEGER NOT NULL,
                    payload TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS meta (
                    key TEXT PRIMARY KEY,
                    value TEXT NOT NULL
                );
                """
            )
            migrated = connection.execute(
                "SELECT value FROM meta WHERE key = 'legacy_json_migrated'"
            ).fetchone()
            if not migrated and self._legacy_json_path.exists():
                self._migrate_legacy_json(connection)
            connection.execute(
                "INSERT OR IGNORE INTO meta (key, value) VALUES ('queue_seq', '0')"
            )
            connection.execute(
                "INSERT OR IGNORE INTO meta (key, value) VALUES ('log_seq', '0')"
            )

    def _migrate_legacy_json(self, connection):
        """Import the old JSON store once, without removing the original file."""
        try:
            with self._legacy_json_path.open("r", encoding="utf-8") as source:
                data = json.load(source)
        except (OSError, json.JSONDecodeError):
            data = {}

        for code, payload in data.get("inventory", {}).items():
            connection.execute(
                "INSERT OR IGNORE INTO inventory (code, payload) VALUES (?, ?)",
                (code, json.dumps(payload)),
            )
        for request_id, payload in data.get("request_queue", {}).items():
            connection.execute(
                "INSERT OR IGNORE INTO request_queue (request_id, queue_seq, payload) VALUES (?, ?, ?)",
                (request_id, payload.get("queue_seq", 0), json.dumps(payload)),
            )
        for request_id, payload in data.get("active_checkouts", {}).items():
            connection.execute(
                "INSERT OR IGNORE INTO active_checkouts (request_id, payload) VALUES (?, ?)",
                (request_id, json.dumps(payload)),
            )
        for log_id, payload in data.get("borrow_logs", {}).items():
            connection.execute(
                "INSERT OR IGNORE INTO borrow_logs (log_id, seq, payload) VALUES (?, ?, ?)",
                (log_id, payload.get("seq", 0), json.dumps(payload)),
            )
        for key, value in data.get("meta", {}).items():
            connection.execute(
                "INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)",
                (key, json.dumps(value)),
            )
        connection.execute(
            "INSERT OR REPLACE INTO meta (key, value) VALUES ('legacy_json_migrated', 'true')"
        )

    def load_all(self) -> dict:
        with self._connect() as connection:
            inventory = {
                row["code"]: json.loads(row["payload"])
                for row in connection.execute("SELECT code, payload FROM inventory")
            }
            queue = [
                json.loads(row["payload"])
                for row in connection.execute(
                    "SELECT payload FROM request_queue ORDER BY queue_seq, rowid"
                )
            ]
            active = [
                json.loads(row["payload"])
                for row in connection.execute("SELECT payload FROM active_checkouts")
            ]
            logs = [
                json.loads(row["payload"])
                for row in connection.execute("SELECT payload FROM borrow_logs ORDER BY seq, rowid")
            ]
            meta = {
                row["key"]: json.loads(row["value"])
                for row in connection.execute("SELECT key, value FROM meta")
                if row["key"] in {"queue_seq", "log_seq"}
            }
        return {
            "inventory": inventory,
            "request_queue": queue,
            "active_checkouts": active,
            "borrow_logs": logs,
            "meta": {"queue_seq": 0, "log_seq": 0, **meta},
        }

    def seed_inventory(self, items_map: Dict[str, dict]):
        with self._connect() as connection:
            connection.executemany(
                "INSERT OR REPLACE INTO inventory (code, payload) VALUES (?, ?)",
                [(code, json.dumps(data)) for code, data in items_map.items()],
            )

    def save_inventory_item(self, code: str, data: dict):
        with self._connect() as connection:
            connection.execute(
                "INSERT OR REPLACE INTO inventory (code, payload) VALUES (?, ?)",
                (code, json.dumps(data)),
            )

    def delete_inventory_item(self, code: str):
        with self._connect() as connection:
            connection.execute("DELETE FROM inventory WHERE code = ?", (code,))

    def save_queue_request(self, req_data: dict):
        with self._connect() as connection:
            connection.execute(
                "INSERT OR REPLACE INTO request_queue (request_id, queue_seq, payload) VALUES (?, ?, ?)",
                (req_data["request_id"], req_data.get("queue_seq", 0), json.dumps(req_data)),
            )

    def delete_queue_request(self, req_id: str):
        with self._connect() as connection:
            connection.execute("DELETE FROM request_queue WHERE request_id = ?", (req_id,))

    def save_active_checkout(self, req_data: dict):
        with self._connect() as connection:
            connection.execute(
                "INSERT OR REPLACE INTO active_checkouts (request_id, payload) VALUES (?, ?)",
                (req_data["request_id"], json.dumps(req_data)),
            )

    def delete_active_checkout(self, req_id: str):
        with self._connect() as connection:
            connection.execute("DELETE FROM active_checkouts WHERE request_id = ?", (req_id,))

    def save_log(self, log_data: dict):
        with self._connect() as connection:
            connection.execute(
                "INSERT OR REPLACE INTO borrow_logs (log_id, seq, payload) VALUES (?, ?, ?)",
                (log_data["log_id"], log_data.get("seq", 0), json.dumps(log_data)),
            )

    def save_meta(self, meta_data: dict):
        with self._connect() as connection:
            connection.executemany(
                "INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)",
                [(key, json.dumps(value)) for key, value in meta_data.items()],
            )
