import json
from pathlib import Path
from typing import Dict

from backend.config import Config


class LocalStorageService:
    def __init__(self):
        self.mode = "local_fallback"
        self.status_message = "Local JSON Storage (Active)"
        self._local_path: Path = Config.LOCAL_DB_PATH

    def _read_local(self) -> dict:
        if not self._local_path.exists():
            return {
                "inventory": {},
                "request_queue": {},
                "active_checkouts": {},
                "borrow_logs": {},
                "meta": {"queue_seq": 0, "log_seq": 0},
            }
        try:
            with open(self._local_path, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            return {
                "inventory": {},
                "request_queue": {},
                "active_checkouts": {},
                "borrow_logs": {},
                "meta": {"queue_seq": 0, "log_seq": 0},
            }

    def _write_local(self, data: dict):
        self._local_path.parent.mkdir(parents=True, exist_ok=True)
        with open(self._local_path, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2)

    def load_all(self) -> dict:
        local = self._read_local()
        queue_list = sorted(local["request_queue"].values(), key=lambda r: r.get("queue_seq", 0))
        active_list = list(local["active_checkouts"].values())
        logs_list = sorted(local["borrow_logs"].values(), key=lambda l: l.get("seq", 0))
        return {
            "inventory": local["inventory"],
            "request_queue": queue_list,
            "active_checkouts": active_list,
            "borrow_logs": logs_list,
            "meta": local.get("meta", {"queue_seq": 0, "log_seq": 0}),
        }

    def seed_inventory(self, items_map: Dict[str, dict]):
        local = self._read_local()
        local["inventory"] = items_map
        self._write_local(local)

    def save_inventory_item(self, code: str, data: dict):
        local = self._read_local()
        local["inventory"][code] = data
        self._write_local(local)

    def delete_inventory_item(self, code: str):
        local = self._read_local()
        local["inventory"].pop(code, None)
        self._write_local(local)

    def save_queue_request(self, req_data: dict):
        local = self._read_local()
        local["request_queue"][req_data["request_id"]] = req_data
        self._write_local(local)

    def delete_queue_request(self, req_id: str):
        local = self._read_local()
        local["request_queue"].pop(req_id, None)
        self._write_local(local)

    def save_active_checkout(self, req_data: dict):
        local = self._read_local()
        local["active_checkouts"][req_data["request_id"]] = req_data
        self._write_local(local)

    def delete_active_checkout(self, req_id: str):
        local = self._read_local()
        local["active_checkouts"].pop(req_id, None)
        self._write_local(local)

    def save_log(self, log_data: dict):
        local = self._read_local()
        local["borrow_logs"][log_data["log_id"]] = log_data
        self._write_local(local)

    def save_meta(self, meta_data: dict):
        local = self._read_local()
        local["meta"] = {**local.get("meta", {}), **meta_data}
        self._write_local(local)