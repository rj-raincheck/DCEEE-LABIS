"""
Core Data Structures & Algorithms for the DCEEE Laboratory Inventory System.
Integrates and extends the original CPEN60 backend module:
  1. Hash Table (dict)   -> LaboratoryInventory.inventory  (O(1) lookup by Item Code)
  2. Queue (deque)       -> LabSystemManager.requests      (FIFO borrowing requests)
  3. Arrays (list)       -> active_checkouts & borrow_logs (active rentals & audit trail)
"""

from collections import deque
from datetime import date, datetime
from typing import Dict, List, Optional, Tuple

from backend.core.inventory_seed import INVENTORY_SOURCES


class LaboratoryItem:
    """Represents a single laboratory equipment catalog record."""

    def __init__(
        self,
        name: str,
        available_quantity: int,
        program: str = "EE",
        specifications: str = "",
        borrowed_quantity: int = 0,
        damaged_quantity: int = 0,
    ):
        self.name = name
        self.program = program
        self.specifications = specifications or f"{program} Laboratory Equipment"
        self.available_quantity = int(available_quantity)
        self.borrowed_quantity = int(borrowed_quantity)
        self.damaged_quantity = int(damaged_quantity)
        self.status = self._compute_status()

    @property
    def current_free_stock(self) -> int:
        return max(0, self.available_quantity - self.borrowed_quantity - self.damaged_quantity)

    def _compute_status(self) -> str:
        if self.available_quantity <= 0:
            return "Out of Stock"
        if self.current_free_stock == 0:
            if self.borrowed_quantity > 0:
                return "Fully Borrowed"
            return "Out of Stock"
        return "Available"

    def refresh_status(self) -> str:
        self.status = self._compute_status()
        return self.status

    def to_dict(self, item_code: str) -> dict:
        self.refresh_status()
        return {
            "item_code": item_code,
            "name": self.name,
            "program": self.program,
            "specifications": self.specifications,
            "available_quantity": self.available_quantity,
            "borrowed_quantity": self.borrowed_quantity,
            "damaged_quantity": self.damaged_quantity,
            "free_quantity": self.current_free_stock,
            "status": self.status,
        }

    @classmethod
    def from_dict(cls, data: dict) -> "LaboratoryItem":
        return cls(
            name=data["name"],
            available_quantity=int(data.get("available_quantity", 0)),
            program=data.get("program", "EE"),
            specifications=data.get("specifications", ""),
            borrowed_quantity=int(data.get("borrowed_quantity", 0)),
            damaged_quantity=int(data.get("damaged_quantity", 0)),
        )


class LaboratoryInventory:
    """Hash Table ADT mapping unique Item Codes -> LaboratoryItem objects."""

    def __init__(self):
        self.inventory: Dict[str, LaboratoryItem] = {}

    def add_equipment(
        self,
        item_code: str,
        name: str,
        available_quantity: int,
        program: str = "",
        specifications: str = "",
        quiet: bool = False,
    ) -> Tuple[bool, str]:
        code = item_code.strip().upper()
        clean_name = name.strip()
        if not code:
            return False, "Item code cannot be blank."
        if not clean_name:
            return False, "Item name cannot be blank."
        if int(available_quantity) < 0:
            return False, "Quantity must be a whole number greater than or equal to 0."
        if code in self.inventory:
            return False, f"Item code '{code}' already exists in inventory."

        inferred_program = program or code.partition("-")[0] or "EE"
        new_item = LaboratoryItem(
            name=clean_name,
            available_quantity=int(available_quantity),
            program=inferred_program,
            specifications=specifications.strip(),
        )
        self.inventory[code] = new_item
        if not quiet:
            return True, f"Added '{clean_name}' ({code}) with stock {available_quantity}."
        return True, "OK"

    def update_equipment(
        self,
        item_code: str,
        name: Optional[str] = None,
        specifications: Optional[str] = None,
        available_quantity: Optional[int] = None,
        damaged_quantity: Optional[int] = None,
    ) -> Tuple[bool, str]:
        code = item_code.strip().upper()
        if code not in self.inventory:
            return False, f"Item code '{code}' does not exist in inventory."

        item = self.inventory[code]
        new_name = item.name if name is None else name.strip()
        if not new_name:
            return False, "Item name cannot be blank."

        new_stock = item.available_quantity if available_quantity is None else int(available_quantity)
        new_damaged = item.damaged_quantity if damaged_quantity is None else int(damaged_quantity)

        if new_stock < 0 or new_damaged < 0:
            return False, "Stock and damaged quantities cannot be negative."
        if new_stock < (item.borrowed_quantity + new_damaged):
            return (
                False,
                f"Total stock ({new_stock}) cannot be less than borrowed ({item.borrowed_quantity}) + damaged ({new_damaged}).",
            )

        item.name = new_name
        if specifications is not None:
            item.specifications = specifications.strip() or item.specifications
        item.available_quantity = new_stock
        item.damaged_quantity = new_damaged
        item.refresh_status()
        return True, f"Updated '{code}' successfully."

    def delete_equipment(self, item_code: str) -> Tuple[bool, str]:
        code = item_code.strip().upper()
        if code not in self.inventory:
            return False, f"Item code '{code}' does not exist in inventory."
        item = self.inventory[code]
        if item.borrowed_quantity > 0:
            return (
                False,
                f"Cannot delete '{code}' while {item.borrowed_quantity} unit(s) are currently reserved or borrowed.",
            )
        del self.inventory[code]
        return True, f"Deleted equipment '{code}' from inventory catalog."

    def lookup(self, item_code: str) -> Optional[LaboratoryItem]:
        """O(1) Hash Table direct lookup by unique Item Code."""
        return self.inventory.get(item_code.strip().upper())

    def next_code(self, prefix: str) -> str:
        """Return the next sequential code for a program prefix, e.g. 'EE-45'."""
        prefix_clean = prefix.strip().upper()
        highest = 0
        for code in self.inventory:
            head, _, tail = code.partition("-")
            if head == prefix_clean and tail.isdigit():
                highest = max(highest, int(tail))
        return f"{prefix_clean}-{highest + 1:02d}"

    def list_items(
        self, query: str = "", program: str = "ALL", status: str = "ALL"
    ) -> Tuple[List[dict], bool]:
        """
        Returns (matching_items, is_o1_exact_match).
        Attempts an O(1) Hash Table exact match first when a query is provided.
        Duplicate items and items with zero free stock are not shown.
        """
        q = query.strip()
        q_upper = q.upper()
        q_lower = q.lower()
        exact_hit = False

        if q_upper and q_upper in self.inventory:
            item = self.inventory[q_upper]
            exact_hit = True
            if item.current_free_stock <= 0:  # NEW: hide zero stock
                return [], True
            if (program == "ALL" or item.program == program) and (
                status == "ALL" or item.status == status
            ):
                return [item.to_dict(q_upper)], True

        results = []
        seen_items = set()  # NEW: remembers items already shown
        for code, item in self.inventory.items():
            item.refresh_status()
            if program != "ALL" and item.program != program:
                continue
            if status != "ALL" and item.status != status:
                continue
            if q:
                if (
                    q_lower not in code.lower()
                    and q_lower not in item.name.lower()
                    and q_lower not in item.specifications.lower()
                ):
                    continue

            # NEW: hide items with zero stock
            if item.current_free_stock <= 0:
                continue

            # NEW: hide duplicate items (same name in the same program)
            item_key = (item.program, item.name.strip().lower())
            if item_key in seen_items:
                continue
            seen_items.add(item_key)

            results.append(item.to_dict(code))

        return results, exact_hit


class Request:
    """Represents a single student borrowing request record."""

    def __init__(
        self,
        borrower_id: str,
        borrower_name: str = "",
        intended_borrow_date: str = "",
        intended_borrow_time: str = "",
        request_id: Optional[str] = None,
        date_borrowed: Optional[str] = None,
        queue_seq: int = 0,
    ):
        self.request_id = request_id or f"REQ-{datetime.now().strftime('%Y%m%d%H%M%S%f')[:17]}"
        self.borrower_id = borrower_id.strip()
        self.borrower_name = borrower_name.strip()
        self.date_borrowed = date_borrowed or date.today().strftime("%y-%m-%d")
        self.intended_borrow_date = intended_borrow_date or date.today().isoformat()
        self.intended_borrow_time = intended_borrow_time or datetime.now().strftime("%H:%M")
        self.requested_items: List[dict] = []
        self.in_queue = False
        self.queue_seq = queue_seq
        self.date_returned: Optional[str] = None
        self.damaged_items: Dict[str, int] = {}

    def add(self, item_id: str, quantity: int, inventory_obj: LaboratoryInventory) -> Tuple[bool, str]:
        if self.in_queue:
            return False, "Uneditable. Request is already submitted to the queue."

        code = item_id.strip().upper()
        if code not in inventory_obj.inventory:
            return False, f"Item ID '{code}' does not exist in the inventory catalog."

        lab_item = inventory_obj.inventory[code]
        current_stock = lab_item.current_free_stock

        if quantity <= 0:
            return False, "Quantity must be greater than zero."

        # Account for quantity of the same item already in this cart
        existing = next((i for i in self.requested_items if i["item_id"] == code), None)
        already_in_cart = existing["quantity"] if existing else 0
        if (already_in_cart + quantity) > current_stock:
            return (
                False,
                f"Requested quantity ({already_in_cart + quantity}) exceeds current available stock ({current_stock}) for {code}.",
            )

        if existing:
            existing["quantity"] += quantity
        else:
            self.requested_items.append({"item_id": code, "quantity": quantity})

        return True, f"Added {code} (Qty: {quantity}) to request cart."

    def to_dict(self, inventory_obj: Optional[LaboratoryInventory] = None) -> dict:
        enriched_items = []
        for entry in self.requested_items:
            code = entry["item_id"]
            item_name = (
                inventory_obj.inventory[code].name
                if inventory_obj and code in inventory_obj.inventory
                else entry.get("item_name", "Unknown Equipment")
            )
            enriched_items.append(
                {
                    "item_id": code,
                    "item_name": item_name,
                    "quantity": int(entry["quantity"]),
                }
            )
        return {
            "request_id": self.request_id,
            "borrower_id": self.borrower_id,
            "borrower_name": self.borrower_name,
            "date_borrowed": self.date_borrowed,
            "intended_borrow_date": self.intended_borrow_date,
            "intended_borrow_time": self.intended_borrow_time,
            "requested_items": enriched_items,
            "in_queue": self.in_queue,
            "queue_seq": self.queue_seq,
            "date_returned": self.date_returned,
            "damaged_items": self.damaged_items,
        }

    @classmethod
    def from_dict(cls, data: dict) -> "Request":
        req = cls(
            borrower_id=data["borrower_id"],
            borrower_name=data.get("borrower_name", ""),
            intended_borrow_date=data.get("intended_borrow_date", ""),
            intended_borrow_time=data.get("intended_borrow_time", ""),
            request_id=data.get("request_id"),
            date_borrowed=data.get("date_borrowed"),
            queue_seq=int(data.get("queue_seq", 0)),
        )
        req.requested_items = [
            {"item_id": i["item_id"], "quantity": int(i["quantity"])}
            for i in data.get("requested_items", [])
        ]
        req.in_queue = bool(data.get("in_queue", False))
        req.date_returned = data.get("date_returned")
        req.damaged_items = {k: int(v) for k, v in data.get("damaged_items", {}).items()}
        return req


class LabSystemManager:
    """
    Coordinates the Hash Table (inventory), FIFO Queue (requests deque),
    Active Checkouts Array (to_return), and Permanent Audit History (borrow_logs).
    """

    def __init__(self, persistence=None):
        self.persistence = persistence
        self.catalog = LaboratoryInventory()
        self.requests: deque = deque()      # FIFO Queue ADT
        self.to_return: List[Request] = []  # Active Checkouts Array ADT
        self.borrow_logs: List[dict] = []   # Append-only Audit History Array ADT
        self._queue_seq = 0
        self._log_seq = 0

    def initialize(self):
        """Hydrate ADTs from Firebase Firestore (or local fallback), seeding 88 items if empty."""
        if self.persistence:
            state = self.persistence.load_all()
            if state["inventory"]:
                for code, item_data in state["inventory"].items():
                    self.catalog.inventory[code] = LaboratoryItem.from_dict(item_data)
                for req_data in state["request_queue"]:
                    self.requests.append(Request.from_dict(req_data))
                for active_data in state["active_checkouts"]:
                    self.to_return.append(Request.from_dict(active_data))
                self.borrow_logs = state["borrow_logs"]
                self._queue_seq = state["meta"].get("queue_seq", len(self.requests))
                self._log_seq = state["meta"].get("log_seq", len(self.borrow_logs))
                return

        self.load_default_inventory()
        if self.persistence:
            self.persistence.seed_inventory(
                {code: item.to_dict(code) for code, item in self.catalog.inventory.items()}
            )

    def load_default_inventory(self):
        """Load all 88 official DCEEE equipment items into the Hash Table."""
        for prefix, label, items in INVENTORY_SOURCES:
            for number, (name, qty) in enumerate(items, start=1):
                code = f"{prefix}-{number:02d}"
                self.catalog.add_equipment(
                    code,
                    name,
                    qty,
                    program=prefix,
                    specifications=f"{label} Laboratory Equipment",
                    quiet=True,
                )

    def _append_log(self, action: str, req: Request, notes: str = "") -> dict:
        self._log_seq += 1
        entry = {
            "log_id": f"LOG-{self._log_seq:05d}",
            "seq": self._log_seq,
            "action": action,  # "APPROVED" | "DENIED" | "RETURNED"
            "request_id": req.request_id,
            "borrower_id": req.borrower_id,
            "borrower_name": req.borrower_name,
            "date_borrowed": req.date_borrowed,
            "date_logged": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "date_returned": req.date_returned,
            "items": req.to_dict(self.catalog)["requested_items"],
            "damaged_items": req.damaged_items,
            "notes": notes,
        }
        self.borrow_logs.append(entry)
        if self.persistence:
            self.persistence.save_log(entry)
            self.persistence.save_meta({"queue_seq": self._queue_seq, "log_seq": self._log_seq})
        return entry

    # --- Student / Queue Operations ---

    def submit_borrow_request(
        self,
        borrower_id: str,
        borrower_name: str,
        items: List[dict],
        intended_borrow_date: str = "",
        intended_borrow_time: str = "",
    ) -> Tuple[bool, str, Optional[dict]]:
        b_id = (borrower_id or "").strip()
        b_name = (borrower_name or "").strip()

        if not b_id:
            return False, "Student ID cannot be blank.", None
        if not b_name:
            return False, "Student full name cannot be blank.", None
        if not items or len(items) == 0:
            return False, "Cannot enqueue an empty request list.", None

        self._queue_seq += 1
        req = Request(
            borrower_id=b_id,
            borrower_name=b_name,
            intended_borrow_date=intended_borrow_date,
            intended_borrow_time=intended_borrow_time,
            queue_seq=self._queue_seq,
        )

        # Validate every item before reserving stock (atomic check)
        for entry in items:
            code = str(entry.get("item_id", "")).strip().upper()
            try:
                qty = int(entry.get("quantity", 0))
            except (TypeError, ValueError):
                return False, f"Invalid quantity for item '{code}'.", None

            ok, msg = req.add(code, qty, self.catalog)
            if not ok:
                return False, msg, None

        # Reserve stock in the Hash Table & Enqueue
        updated_codes = []
        for req_item in req.requested_items:
            code = req_item["item_id"]
            qty = req_item["quantity"]
            lab_item = self.catalog.inventory[code]
            lab_item.borrowed_quantity += qty
            lab_item.refresh_status()
            updated_codes.append(code)

        req.in_queue = True
        self.requests.append(req)

        if self.persistence:
            for code in updated_codes:
                self.persistence.save_inventory_item(code, self.catalog.inventory[code].to_dict(code))
            self.persistence.save_queue_request(req.to_dict(self.catalog))
            self.persistence.save_meta({"queue_seq": self._queue_seq, "log_seq": self._log_seq})

        return (
            True,
            f"Request {req.request_id} for Student ID '{b_id}' successfully enqueued (Queue Position #{len(self.requests)}).",
            req.to_dict(self.catalog),
        )

    # --- Admin FIFO Queue Processing ---

    def process_front_request(self, decision: str) -> Tuple[bool, str, Optional[dict]]:
        """
        Strict FIFO Dequeue operation (FR-5).
        decision: 'approve' or 'deny'
        """
        if len(self.requests) == 0:
            return False, "The borrowing queue is currently empty.", None

        action = (decision or "").strip().lower()
        if action not in ("approve", "deny"):
            return False, "Invalid decision. Must be 'approve' or 'deny'.", None

        front_req: Request = self.requests.popleft()
        front_req.in_queue = False

        if self.persistence:
            self.persistence.delete_queue_request(front_req.request_id)

        if action == "approve":
            self.to_return.append(front_req)
            if self.persistence:
                self.persistence.save_active_checkout(front_req.to_dict(self.catalog))
            log_entry = self._append_log("APPROVED", front_req, "Approved from front of FIFO queue.")
            return (
                True,
                f"Request {front_req.request_id} for {front_req.borrower_id} approved and moved to Active Checkouts.",
                {"request": front_req.to_dict(self.catalog), "log": log_entry},
            )

        # Denied: release reserved stock back into Hash Table
        updated_codes = []
        for req_item in front_req.requested_items:
            code = req_item["item_id"]
            qty = req_item["quantity"]
            if code in self.catalog.inventory:
                lab_item = self.catalog.inventory[code]
                lab_item.borrowed_quantity = max(0, lab_item.borrowed_quantity - qty)
                lab_item.refresh_status()
                updated_codes.append(code)

        if self.persistence:
            for code in updated_codes:
                self.persistence.save_inventory_item(code, self.catalog.inventory[code].to_dict(code))

        log_entry = self._append_log("DENIED", front_req, "Denied from FIFO queue; reserved stock released.")
        return (
            True,
            f"Request {front_req.request_id} for {front_req.borrower_id} denied and reserved stock restored.",
            {"request": front_req.to_dict(self.catalog), "log": log_entry},
        )

    # --- Return Processing (with Damage Tracking from original .py) ---

    def return_items(
        self,
        borrower_id: str,
        request_id: Optional[str] = None,
        damage_map: Optional[Dict[str, int]] = None,
    ) -> Tuple[bool, str, Optional[dict]]:
        b_id = (borrower_id or "").strip()
        target_req = None

        for req in self.to_return:
            if request_id and req.request_id == request_id:
                target_req = req
                break
            if not request_id and req.borrower_id == b_id:
                target_req = req
                break

        if not target_req:
            return False, f"No active checkout record found for Student ID '{b_id}'.", None

        damage_clean: Dict[str, int] = {}
        if damage_map:
            for item_id, d_qty in damage_map.items():
                code = item_id.strip().upper()
                try:
                    d_val = int(d_qty)
                except (TypeError, ValueError):
                    return False, f"Invalid damaged quantity for '{code}'.", None

                match = next((i for i in target_req.requested_items if i["item_id"] == code), None)
                if not match:
                    return False, f"Item '{code}' was not part of this active checkout.", None
                if d_val < 0 or d_val > match["quantity"]:
                    return (
                        False,
                        f"Damaged quantity for '{code}' must be between 0 and {match['quantity']}.",
                        None,
                    )
                if d_val > 0:
                    damage_clean[code] = d_val

        updated_codes = []
        for req_item in target_req.requested_items:
            code = req_item["item_id"]
            qty = req_item["quantity"]
            if code in self.catalog.inventory:
                lab_item = self.catalog.inventory[code]
                lab_item.borrowed_quantity = max(0, lab_item.borrowed_quantity - qty)
                if code in damage_clean:
                    lab_item.damaged_quantity += damage_clean[code]
                lab_item.refresh_status()
                updated_codes.append(code)

        self.to_return.remove(target_req)
        target_req.date_returned = date.today().isoformat()
        target_req.damaged_items = damage_clean

        if self.persistence:
            for code in updated_codes:
                self.persistence.save_inventory_item(code, self.catalog.inventory[code].to_dict(code))
            self.persistence.delete_active_checkout(target_req.request_id)

        notes = (
            f"Returned with damaged units: {damage_clean}"
            if damage_clean
            else "All items returned in good condition."
        )
        log_entry = self._append_log("RETURNED", target_req, notes)

        return (
            True,
            f"Return completed for Student ID '{target_req.borrower_id}' ({target_req.request_id}).",
            {"request": target_req.to_dict(self.catalog), "log": log_entry},
        )

    # --- Inventory CRUD Wrappers (syncing with Firebase) ---

    def add_equipment(
        self, program: str, name: str, available_quantity: int, specifications: str = "", custom_code: str = ""
    ) -> Tuple[bool, str, Optional[dict]]:
        prefix = (program or "EE").strip().upper()
        code = custom_code.strip().upper() if custom_code.strip() else self.catalog.next_code(prefix)
        ok, msg = self.catalog.add_equipment(
            code, name, available_quantity, program=prefix, specifications=specifications
        )
        if not ok:
            return False, msg, None
        item_dict = self.catalog.inventory[code].to_dict(code)
        if self.persistence:
            self.persistence.save_inventory_item(code, item_dict)
        return True, msg, item_dict

    def update_equipment(self, item_code: str, payload: dict) -> Tuple[bool, str, Optional[dict]]:
        ok, msg = self.catalog.update_equipment(
            item_code,
            name=payload.get("name"),
            specifications=payload.get("specifications"),
            available_quantity=payload.get("available_quantity"),
            damaged_quantity=payload.get("damaged_quantity"),
        )
        if not ok:
            return False, msg, None
        code = item_code.strip().upper()
        item_dict = self.catalog.inventory[code].to_dict(code)
        if self.persistence:
            self.persistence.save_inventory_item(code, item_dict)
        return True, msg, item_dict

    def delete_equipment(self, item_code: str) -> Tuple[bool, str]:
        code = item_code.strip().upper()
        ok, msg = self.catalog.delete_equipment(code)
        if ok and self.persistence:
            self.persistence.delete_inventory_item(code)
        return ok, msg

    # --- Search by Student ID (Core Operation 5) ---

    def search_by_student_id(self, student_id: str) -> Tuple[bool, str, Optional[dict]]:
        s_id = (student_id or "").strip()
        if not s_id:
            return False, "Student ID cannot be blank.", None

        pending = []
        for idx, req in enumerate(self.requests, start=1):
            if req.borrower_id.lower() == s_id.lower():
                entry = req.to_dict(self.catalog)
                entry["queue_position"] = idx
                pending.append(entry)

        active = [
            req.to_dict(self.catalog)
            for req in self.to_return
            if req.borrower_id.lower() == s_id.lower()
        ]

        history = [
            log
            for log in reversed(self.borrow_logs)
            if log.get("borrower_id", "").lower() == s_id.lower()
        ]

        return (
            True,
            "OK",
            {
                "student_id": s_id,
                "pending_queue": pending,
                "active_checkouts": active,
                "history": history,
            },
        )

    def get_dashboard_stats(self) -> dict:
        total_types = len(self.catalog.inventory)
        total_units = sum(i.available_quantity for i in self.catalog.inventory.values())
        free_units = sum(i.current_free_stock for i in self.catalog.inventory.values())
        borrowed_units = sum(i.borrowed_quantity for i in self.catalog.inventory.values())
        damaged_units = sum(i.damaged_quantity for i in self.catalog.inventory.values())
        return {
            "total_equipment_types": total_types,
            "total_units": total_units,
            "available_units": free_units,
            "borrowed_units": borrowed_units,
            "damaged_units": damaged_units,
            "pending_queue_count": len(self.requests),
            "active_checkouts_count": len(self.to_return),
            "borrow_logs_count": len(self.borrow_logs),
            "front_of_queue_id": self.requests[0].request_id if self.requests else None,
        }
