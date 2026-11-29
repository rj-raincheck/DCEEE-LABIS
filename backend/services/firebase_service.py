"""
Firebase Firestore Persistence Service.
Uses firebase-admin when credentials are provided (serviceAccountKey.json or
FIREBASE_CREDENTIALS_JSON env var). Falls back gracefully to a local JSON
file (backend/data/local_db.json) so the app runs immediately out-of-the-box
before Firebase credentials are configured.
"""

import json
import os
from pathlib import Path
from typing import Dict, List

from backend.config import Config

try:
    import firebase_admin
    from firebase_admin import credentials, firestore
    FIREBASE_SDK_AVAILABLE = True
except ImportError:
    FIREBASE_SDK_AVAILABLE = False


class FirebaseService:
    COL_INVENTORY = "inventory"
    COL_QUEUE = "request_queue"
    COL_ACTIVE = "active_checkouts"
    COL_LOGS = "borrow_logs"
    COL_META = "system_meta"

    def __init__(self):
        self.db = None
        self.mode = "local_fallback"
        self.status_message = "Local JSON fallback (add serviceAccountKey.json for Firebase Firestore)"
        self._local_path: Path = Config.LOCAL_DB_PATH
        self._init_firebase()

    def _init_firebase(self):
        if not FIREBASE_SDK_AVAILABLE:
            self.status_message = "firebase-admin not installed; using local JSON fallback"
            return

        cred = None
        if Config.FIREBASE_CREDENTIALS_JSON:
            try:
                cred_dict = json.loads(Config.FIREBASE_CREDENTIALS_JSON)
                cred = credentials.Certificate(cred_dict)
            except Exception as exc:
                self.status_message = f"Invalid FIREBASE_CREDENTIALS_JSON ({exc}); using local fallback"
                return
        elif os.path.exists(Config.FIREBASE_CREDENTIALS_PATH):
            try:
                cred = credentials.Certificate(Config.FIREBASE_CREDENTIALS_PATH)
            except Exception as exc:
                self.status_message = f"Failed to load Firebase key ({exc}); using local fallback"
                return
        else:
            return

        try:
            if not firebase_admin._apps:
                firebase_admin.initialize_app(cred)
            self.db = firestore.client()
            self.mode = "firebase_firestore"
            self.status_message = "Connected to Firebase Firestore (Live)"
        except Exception as exc:
            self.db = None
            self.mode = "local_fallback"
            self.status_message = f"Firebase init failed ({exc}); using local JSON fallback"

    # ---------------- Local Fallback Helpers ----------------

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

    # ---------------- Public CRUD Operations ----------------

    def load_all(self) -> dict:
        if self.db:
            inventory = {
                doc.id: doc.to_dict()
                for doc in self.db.collection(self.COL_INVENTORY).stream()
            }
            queue_docs = [
                doc.to_dict()
                for doc in self.db.collection(self.COL_QUEUE).stream()
            ]
            queue_docs.sort(key=lambda r: r.get("queue_seq", 0))

            active_docs = [
                doc.to_dict()
                for doc in self.db.collection(self.COL_ACTIVE).stream()
            ]
            log_docs = [
                doc.to_dict()
                for doc in self.db.collection(self.COL_LOGS).stream()
            ]
            log_docs.sort(key=lambda l: l.get("seq", 0))

            meta_snap = self.db.collection(self.COL_META).document("counters").get()
            meta = meta_snap.to_dict() if meta_snap.exists else {"queue_seq": 0, "log_seq": 0}
            return {
                "inventory": inventory,
                "request_queue": queue_docs,
                "active_checkouts": active_docs,
                "borrow_logs": log_docs,
                "meta": meta,
            }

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
        if self.db:
            batch = self.db.batch()
            count = 0
            for code, data in items_map.items():
                ref = self.db.collection(self.COL_INVENTORY).document(code)
                batch.set(ref, data)
                count += 1
                if count % 400 == 0:
                    batch.commit()
                    batch = self.db.batch()
            batch.commit()
            return

        local = self._read_local()
        local["inventory"] = items_map
        self._write_local(local)

    def save_inventory_item(self, code: str, data: dict):
        if self.db:
            self.db.collection(self.COL_INVENTORY).document(code).set(data)
            return
        local = self._read_local()
        local["inventory"][code] = data
        self._write_local(local)

    def delete_inventory_item(self, code: str):
        if self.db:
            self.db.collection(self.COL_INVENTORY).document(code).delete()
            return
        local = self._read_local()
        local["inventory"].pop(code, None)
        self._write_local(local)

    def save_queue_request(self, req_data: dict):
        req_id = req_data["request_id"]
        if self.db:
            self.db.collection(self.COL_QUEUE).document(req_id).set(req_data)
            return
        local = self._read_local()
        local["request_queue"][req_id] = req_data
        self._write_local(local)

    def delete_queue_request(self, req_id: str):
        if self.db:
            self.db.collection(self.COL_QUEUE).document(req_id).delete()
            return
        local = self._read_local()
        local["request_queue"].pop(req_id, None)
        self._write_local(local)

    def save_active_checkout(self, req_data: dict):
        req_id = req_data["request_id"]
        if self.db:
            self.db.collection(self.COL_ACTIVE).document(req_id).set(req_data)
            return
        local = self._read_local()
        local["active_checkouts"][req_id] = req_data
        self._write_local(local)

    def delete_active_checkout(self, req_id: str):
        if self.db:
            self.db.collection(self.COL_ACTIVE).document(req_id).delete()
            return
        local = self._read_local()
        local["active_checkouts"].pop(req_id, None)
        self._write_local(local)

    def save_log(self, log_data: dict):
        log_id = log_data["log_id"]
        if self.db:
            self.db.collection(self.COL_LOGS).document(log_id).set(log_data)
            return
        local = self._read_local()
        local["borrow_logs"][log_id] = log_data
        self._write_local(local)

    def save_meta(self, meta_data: dict):
        if self.db:
            self.db.collection(self.COL_META).document("counters").set(meta_data, merge=True)
            return
        local = self._read_local()
        local["meta"] = {**local.get("meta", {}), **meta_data}
        self._write_local(local)
