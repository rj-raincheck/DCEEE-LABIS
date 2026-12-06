"""
Flask REST API & Production Static Server for the CvSU DCEEE Laboratory Inventory System.
Bridges the React + TypeScript (.tsx) frontend with the Python ADT backend
- In development: Vite serves the .tsx frontend on http://localhost:5173 and proxies /api -> http://127.0.0.1:5000.
- In production: Run `npm run build` inside frontend/ and Flask serves frontend/dist automatically.
"""

import secrets
from functools import wraps
from pathlib import Path
from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
from backend.config import Config
from backend.core.inventory_seed import PROGRAMS
from backend.core.lab_system import LabSystemManager
from backend.services.local_storage import LocalStorageService


class IDCheck:
    def __init__(self, min=9, max=11):
        self.min = min
        self.max = max

    def is_valid(self, value):
        student_id = str(value or "").strip()
        return (
            student_id.isascii()
            and student_id.isdigit()
            and self.min <= len(student_id) < self.max
        )

    def error_message(self):
        return "Invalid student number. Must be between 9 to 11 digits"


student_id_validator = IDCheck()


def create_app(persistence=None):
    dist_dir = Path(__file__).resolve().parent.parent / "frontend" / "dist"
    app = Flask(__name__, static_folder=str(dist_dir), static_url_path="")
    app.config["SECRET_KEY"] = Config.SECRET_KEY
    CORS(app)

    db_service = persistence if persistence is not None else LocalStorageService()
    manager = LabSystemManager(persistence=db_service)
    manager.initialize()

    # Active admin bearer tokens stored in memory for the running server session
    admin_tokens = set()

    def require_admin(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            auth_header = request.headers.get("Authorization", "")
            token = auth_header.replace("Bearer ", "").strip()
            if not token or token not in admin_tokens:
                return jsonify({"ok": False, "error": "Administrator authentication required."}), 401
            return fn(*args, **kwargs)

        return wrapper

    # ---------------- Frontend Production Static Routes ----------------

    @app.route("/", defaults={"path": ""})
    @app.route("/<path:path>")
    def serve_frontend(path):
        if path.startswith("api/"):
            return jsonify({"ok": False, "error": "API endpoint not found."}), 404

        if dist_dir.exists():
            candidate = dist_dir / path
            if path and candidate.is_file():
                return send_from_directory(dist_dir, path)
            index_file = dist_dir / "index.html"
            if index_file.is_file():
                return send_from_directory(dist_dir, "index.html")

        return (
            "<h2>DCEEE Lab Inventory API is running.</h2>"
            "<p>For development, run <code>cd frontend &amp;&amp; npm install &amp;&amp; npm run dev</code> "
            "and open <code>http://localhost:5173</code>.</p>"
            "<p>For production serving through Flask, run <code>cd frontend &amp;&amp; npm run build</code>.</p>",
            200,
            {"Content-Type": "text/html; charset=utf-8"},
        )

    # ---------------- Public / Student API Routes ----------------

    @app.route("/api/system/status", methods=["GET"])
    def system_status():
        return jsonify({
            "ok": True,
            "database_mode": db_service.mode if db_service else "memory",
            "database_message": db_service.status_message if db_service else "In-memory",
            "programs": [{"prefix": p, "label": lbl} for p, lbl in PROGRAMS],
            "stats": manager.get_dashboard_stats(),
        })

    @app.route("/api/inventory", methods=["GET"])
    def get_inventory():
        query = request.args.get("q", "")
        program = request.args.get("program", "ALL").upper()
        status = request.args.get("status", "ALL")
        items, exact_o1_hit = manager.catalog.list_items(
            query=query,
            program=program,
            status=status,
        )
        return jsonify({
            "ok": True,
            "items": items,
            "count": len(items),
            "exact_o1_match": exact_o1_hit,
        })

    @app.route("/api/inventory/<item_code>", methods=["GET"])
    def lookup_inventory_item(item_code):
        item = manager.catalog.lookup(item_code)
        if not item:
            return jsonify({"ok": False, "error": f"Item '{item_code.upper()}' not found."}), 404
        return jsonify({"ok": True, "item": item.to_dict(item_code.upper()), "complexity": "O(1)"})

    @app.route("/api/requests", methods=["POST"])
    def submit_request():
        payload = request.get_json(silent=True) or {}
        if not student_id_validator.is_valid(payload.get("borrower_id")):
            return jsonify({"ok": False, "error": student_id_validator.error_message()}), 400
        ok, msg, req_dict = manager.submit_borrow_request(
            borrower_id=payload.get("borrower_id", ""),
            borrower_name=payload.get("borrower_name", ""),
            items=payload.get("items", []),
            intended_borrow_date=payload.get("intended_borrow_date", ""),
            intended_borrow_time=payload.get("intended_borrow_time", ""),
        )
        if not ok:
            return jsonify({"ok": False, "error": msg}), 400
        return jsonify({"ok": True, "message": msg, "request": req_dict}), 201

    @app.route("/api/queue", methods=["GET"])
    def view_queue():
        queue_list = []
        for pos, req in enumerate(manager.requests, start=1):
            entry = req.to_dict(manager.catalog)
            entry["queue_position"] = pos
            queue_list.append(entry)
        return jsonify({"ok": True, "queue": queue_list, "count": len(queue_list)})

    @app.route("/api/student/track/<student_id>", methods=["GET"])
    def track_student(student_id):
        if not student_id_validator.is_valid(student_id):
            return jsonify({"ok": False, "error": student_id_validator.error_message()}), 400
        ok, msg, data = manager.search_by_student_id(student_id)
        if not ok:
            return jsonify({"ok": False, "error": msg}), 400
        return jsonify({"ok": True, **data})

    # ---------------- Admin Authentication Routes ----------------

    @app.route("/api/admin/login", methods=["POST"])
    def admin_login():
        payload = request.get_json(silent=True) or {}
        password = payload.get("password", "")
        if password != Config.ADMIN_PASSWORD:
            return jsonify({"ok": False, "error": "Incorrect administrator password."}), 401
        token = secrets.token_hex(24)
        admin_tokens.add(token)
        return jsonify({"ok": True, "token": token, "message": "Admin access granted."})

    @app.route("/api/admin/logout", methods=["POST"])
    def admin_logout():
        auth_header = request.headers.get("Authorization", "")
        token = auth_header.replace("Bearer ", "").strip()
        admin_tokens.discard(token)
        return jsonify({"ok": True, "message": "Admin session closed."})

    # ---------------- Admin Protected Routes ----------------

    @app.route("/api/admin/stats", methods=["GET"])
    @require_admin
    def admin_stats():
        return jsonify({"ok": True, "stats": manager.get_dashboard_stats()})

    @app.route("/api/admin/queue/process", methods=["POST"])
    @require_admin
    def admin_process_queue():
        payload = request.get_json(silent=True) or {}
        decision = payload.get("decision", "")
        ok, msg, result = manager.process_front_request(decision)
        if not ok:
            return jsonify({"ok": False, "error": msg}), 400
        return jsonify({"ok": True, "message": msg, "result": result})

    @app.route("/api/admin/checkouts", methods=["GET"])
    @require_admin
    def admin_checkouts():
        q = request.args.get("q", "").strip().lower()
        records = [req.to_dict(manager.catalog) for req in manager.to_return]
        if q:
            records = [
                r
                for r in records
                if q in r["borrower_id"].lower()
                or q in r["borrower_name"].lower()
                or q in r["request_id"].lower()
            ]
        return jsonify({"ok": True, "checkouts": records, "count": len(records)})

    @app.route("/api/admin/returns", methods=["POST"])
    @require_admin
    def admin_process_return():
        payload = request.get_json(silent=True) or {}
        if not student_id_validator.is_valid(payload.get("borrower_id")):
            return jsonify({"ok": False, "error": student_id_validator.error_message()}), 400
        ok, msg, result = manager.return_items(
            borrower_id=payload.get("borrower_id", ""),
            request_id=payload.get("request_id"),
            damage_map=payload.get("damaged_items", {}),
        )
        if not ok:
            return jsonify({"ok": False, "error": msg}), 400
        return jsonify({"ok": True, "message": msg, "result": result})

    @app.route("/api/admin/inventory", methods=["POST"])
    @require_admin
    def admin_add_equipment():
        payload = request.get_json(silent=True) or {}
        try:
            qty = int(payload.get("available_quantity", 0))
        except (TypeError, ValueError):
            return jsonify({"ok": False, "error": "Quantity must be a valid integer."}), 400

        ok, msg, item = manager.add_equipment(
            program=payload.get("program", "EE"),
            name=payload.get("name", ""),
            available_quantity=qty,
            specifications=payload.get("specifications", ""),
            custom_code=payload.get("item_code", ""),
        )
        if not ok:
            return jsonify({"ok": False, "error": msg}), 400
        return jsonify({"ok": True, "message": msg, "item": item}), 201

    @app.route("/api/admin/inventory/<item_code>", methods=["PUT"])
    @require_admin
    def admin_update_equipment(item_code):
        payload = request.get_json(silent=True) or {}
        ok, msg, item = manager.update_equipment(item_code, payload)
        if not ok:
            return jsonify({"ok": False, "error": msg}), 400
        return jsonify({"ok": True, "message": msg, "item": item})

    @app.route("/api/admin/inventory/<item_code>", methods=["DELETE"])
    @require_admin
    def admin_delete_equipment(item_code):
        ok, msg = manager.delete_equipment(item_code)
        if not ok:
            return jsonify({"ok": False, "error": msg}), 400
        return jsonify({"ok": True, "message": msg})

    @app.route("/api/admin/inventory/next-code/<prefix>", methods=["GET"])
    @require_admin
    def admin_next_code(prefix):
        return jsonify({"ok": True, "next_code": manager.catalog.next_code(prefix)})

    @app.route("/api/admin/logs", methods=["GET"])
    @require_admin
    def admin_logs():
        action_filter = request.args.get("action", "ALL").upper()
        q = request.args.get("q", "").strip().lower()
        logs = list(reversed(manager.borrow_logs))
        if action_filter != "ALL":
            logs = [l for l in logs if l["action"] == action_filter]
        if q:
            logs = [
                l
                for l in logs
                if q in l["borrower_id"].lower()
                or q in l["borrower_name"].lower()
                or q in l["request_id"].lower()
            ]
        return jsonify({"ok": True, "logs": logs, "count": len(logs)})

    return app