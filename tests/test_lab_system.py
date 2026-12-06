"""
Automated Test Suite covering TC-01 through TC-15 from REVISED-CPEN60.pdf
plus damage tracking on return from the original Python backend.
Run with: python -m unittest discover -s tests -v
"""

import unittest
from backend.core.inventory_seed import CPE_ITEMS, ECE_ITEMS, EE_ITEMS
from backend.core.lab_system import LabSystemManager


class TestDCEELabSystem(unittest.TestCase):
    def setUp(self):
        self.mgr = LabSystemManager(persistence=None)
        self.mgr.initialize()

    def test_seed_inventory_count(self):
        expected_total = len(EE_ITEMS) + len(CPE_ITEMS) + len(ECE_ITEMS)
        self.assertEqual(len(self.mgr.catalog.inventory), expected_total)
        self.assertIn("EE-01", self.mgr.catalog.inventory)
        self.assertIn(f"CPE-{len(CPE_ITEMS):02d}", self.mgr.catalog.inventory)
        self.assertIn(f"ECE-{len(ECE_ITEMS):02d}", self.mgr.catalog.inventory)

    def test_tc01_valid_enqueue(self):
        ok, msg, req = self.mgr.submit_borrow_request(
            "251016767", "Juan Dela Cruz", [{"item_id": "EE-02", "quantity": 2}]
        )
        self.assertTrue(ok, msg)
        self.assertEqual(len(self.mgr.requests), 1)
        self.assertEqual(self.mgr.catalog.lookup("EE-02").borrowed_quantity, 2)

    def test_tc02_blank_student_id_rejected(self):
        ok, msg, _ = self.mgr.submit_borrow_request(
            "   ", "Juan Dela Cruz", [{"item_id": "EE-02", "quantity": 1}]
        )
        self.assertFalse(ok)
        self.assertIn("Student ID", msg)

    def test_tc03_nonexistent_item_rejected(self):
        ok, msg, _ = self.mgr.submit_borrow_request(
            "251015011", "Maria Clara", [{"item_id": "9999", "quantity": 1}]
        )
        self.assertFalse(ok)
        self.assertIn("does not exist", msg)

    def test_tc04_negative_or_excess_quantity_rejected(self):
        ok_neg, _, _ = self.mgr.submit_borrow_request(
            "251015011", "Maria Clara", [{"item_id": "EE-02", "quantity": -2}]
        )
        self.assertFalse(ok_neg)

        ok_over, _, _ = self.mgr.submit_borrow_request(
            "251015011", "Maria Clara", [{"item_id": "EE-02", "quantity": 99}]
        )
        self.assertFalse(ok_over)

    def test_tc05_boundary_exact_stock_marks_fully_borrowed(self):
        # EE-02 (Digital Multimeter) has stock 5
        ok, _, _ = self.mgr.submit_borrow_request(
            "251015011", "Boundary Student", [{"item_id": "EE-02", "quantity": 5}]
        )
        self.assertTrue(ok)
        item = self.mgr.catalog.lookup("EE-02")
        self.assertEqual(item.current_free_stock, 0)
        self.assertEqual(item.status, "Fully Borrowed")

    def test_tc06_tc07_catalog_and_o1_lookup(self):
        items, exact = self.mgr.catalog.list_items(query="EE-01")
        self.assertTrue(exact)
        self.assertEqual(len(items), 1)
        self.assertEqual(items[0]["name"], "DC Power Supply")

    def test_tc09_approve_front_fifo(self):
        self.mgr.submit_borrow_request("251010001", "First", [{"item_id": "EE-02", "quantity": 1}])
        self.mgr.submit_borrow_request("251010002", "Second", [{"item_id": "EE-02", "quantity": 1}])

        ok, _, res = self.mgr.process_front_request("approve")
        self.assertTrue(ok)
        self.assertEqual(res["request"]["borrower_id"], "251010001")
        self.assertEqual(len(self.mgr.requests), 1)
        self.assertEqual(len(self.mgr.to_return), 1)
        self.assertEqual(self.mgr.borrow_logs[-1]["action"], "APPROVED")

    def test_tc10_deny_releases_stock(self):
        self.mgr.submit_borrow_request("251010001", "First", [{"item_id": "EE-02", "quantity": 5}])
        self.assertEqual(self.mgr.catalog.lookup("EE-02").status, "Fully Borrowed")

        ok, _, _ = self.mgr.process_front_request("deny")
        self.assertTrue(ok)
        self.assertEqual(self.mgr.catalog.lookup("EE-02").borrowed_quantity, 0)
        self.assertEqual(self.mgr.catalog.lookup("EE-02").status, "Available")
        self.assertEqual(self.mgr.borrow_logs[-1]["action"], "DENIED")

    def test_tc11_return_with_damage_tracking(self):
        self.mgr.submit_borrow_request("251016767", "Test User", [{"item_id": "EE-02", "quantity": 3}])
        self.mgr.process_front_request("approve")

        ok, _, _ = self.mgr.return_items("251016767", damage_map={"EE-02": 1})
        self.assertTrue(ok)
        item = self.mgr.catalog.lookup("EE-02")
        self.assertEqual(item.borrowed_quantity, 0)
        self.assertEqual(item.damaged_quantity, 1)
        self.assertEqual(item.current_free_stock, 4)
        self.assertEqual(item.status, "Available")
        self.assertEqual(len(self.mgr.to_return), 0)
        self.assertEqual(self.mgr.borrow_logs[-1]["action"], "RETURNED")

    def test_tc12_tc13_tc14_add_duplicate_delete_equipment(self):
        expected_next_ee = f"EE-{len(EE_ITEMS) + 1:02d}"
        ok, _, item = self.mgr.add_equipment("EE", "Resistor Kit", 10, "Assorted 1/4W")
        self.assertTrue(ok)
        self.assertEqual(item["item_code"], expected_next_ee)

        dup_ok, _, _ = self.mgr.add_equipment("EE", "Duplicate", 5, custom_code="EE-01")
        self.assertFalse(dup_ok)

        del_ok, _ = self.mgr.delete_equipment(expected_next_ee)
        self.assertTrue(del_ok)
        self.assertIsNone(self.mgr.catalog.lookup(expected_next_ee))

    def test_student_id_tracking(self):
        # CPE-07 (Logic probe) has stock 5 in the updated seed catalog
        ok_req, msg, _ = self.mgr.submit_borrow_request(
            "251019999", "Tracker Student", [{"item_id": "EE-05", "quantity": 2}]
        )
        self.assertTrue(ok_req, msg)
        ok, _, data = self.mgr.search_by_student_id("251019999")
        self.assertTrue(ok)
        self.assertEqual(len(data["pending_queue"]), 1)
        self.assertEqual(data["pending_queue"][0]["queue_position"], 1)


if __name__ == "__main__":
    unittest.main()