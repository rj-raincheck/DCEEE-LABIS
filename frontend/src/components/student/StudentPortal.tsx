import React, { useCallback, useEffect, useState } from "react";
import { api } from "../../services/api";
import type {
  CartItem,
  DashboardStats,
  EquipmentItem,
  EquipmentStatusFilter,
  ProgramPrefix,
  ToastType,
} from "../../types";
import { BorrowRequestForm } from "./BorrowRequestForm";
import { InventoryTable } from "./InventoryTable";

interface StudentPortalProps {
  stats: DashboardStats | null;
  refreshTrigger: number;
  onRefreshSystemStatus: () => Promise<void>;
  onOpenQueue: () => void;
  onOpenTracker: () => void;
  onToast: (message: string, type?: ToastType) => void;
}

export const StudentPortal: React.FC<StudentPortalProps> = ({
  stats,
  refreshTrigger,
  onRefreshSystemStatus,
  onOpenQueue,
  onOpenTracker,
  onToast,
}) => {
  const [items, setItems] = useState<EquipmentItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [programFilter, setProgramFilter] = useState<ProgramPrefix>("ALL");
  const [statusFilter, setStatusFilter] = useState<EquipmentStatusFilter>("ALL");

  const [cart, setCart] = useState<CartItem[]>([]);

  // Debounce search input
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(searchQuery), 180);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  const fetchInventory = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getInventory({
        q: debouncedSearch,
        program: programFilter,
        status: statusFilter,
      });
      setItems(res.items);
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Failed to load inventory.", "error");
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, programFilter, statusFilter, onToast]);

  useEffect(() => {
    fetchInventory();
  }, [fetchInventory, refreshTrigger]);

  const addItemToCart = useCallback(
    (item: EquipmentItem, qty = 1) => {
      if (item.free_quantity <= 0) {
        onToast(`${item.item_code} currently has 0 free units available.`, "error");
        return;
      }
      setCart((prev) => {
        const existing = prev.find((c) => c.item_id === item.item_code);
        const currentQty = existing ? existing.quantity : 0;
        if (currentQty + qty > item.free_quantity) {
          onToast(
            `Cannot add ${qty} unit(s) of ${item.item_code}. Only ${item.free_quantity} unit(s) free.`,
            "error"
          );
          return prev;
        }
        if (existing) {
          return prev.map((c) =>
            c.item_id === item.item_code
              ? { ...c, quantity: c.quantity + qty, max_free: item.free_quantity }
              : c
          );
        }
        return [
          ...prev,
          {
            item_id: item.item_code,
            name: item.name,
            quantity: qty,
            max_free: item.free_quantity,
          },
        ];
      });
    },
    [onToast]
  );

  const handleQuickAddItem = useCallback(
    (item: EquipmentItem, qty: number) => {
      addItemToCart(item, qty);
      onToast(`O(1) Lookup: Added ${item.item_code} (x${qty}) to cart.`, "success");
    },
    [addItemToCart, onToast]
  );

  const handleUpdateQty = useCallback(
    (itemCode: string, delta: number) => {
      const latest = items.find((i) => i.item_code === itemCode);
      setCart((prev) =>
        prev
          .map((entry) => {
            if (entry.item_id !== itemCode) return entry;
            const maxAllowed = latest ? latest.free_quantity : entry.max_free;
            const nextQty = entry.quantity + delta;
            if (nextQty > maxAllowed) {
              onToast(`Only ${maxAllowed} unit(s) available for ${itemCode}.`, "error");
              return entry;
            }
            return { ...entry, quantity: nextQty };
          })
          .filter((entry) => entry.quantity > 0)
      );
    },
    [items, onToast]
  );

  const handleRemoveItem = useCallback((itemCode: string) => {
    setCart((prev) => prev.filter((c) => c.item_id !== itemCode));
  }, []);

  const handleClearCart = useCallback(() => {
    setCart([]);
  }, []);

  const handleRequestSubmitted = useCallback(async () => {
    await Promise.all([fetchInventory(), onRefreshSystemStatus()]);
  }, [fetchInventory, onRefreshSystemStatus]);

  return (
    <section className="workspace-view">
      <div className="page-intro">
        <div>
          <h2>Laboratory Equipment Catalog &amp; Digital Request Form</h2>
        </div>
        <div className="quick-metrics">
          <div className="mini-stat">
            <span className="mini-stat-label">Catalog Items</span>
            <strong>{stats?.total_equipment_types ?? 0}</strong>
          </div>
          <div className="mini-stat">
            <span className="mini-stat-label">Units Available</span>
            <strong>{stats?.available_units ?? 0}</strong>
          </div>
          <div className="mini-stat">
            <span className="mini-stat-label">Pending in Queue</span>
            <strong>{stats?.pending_queue_count ?? 0}</strong>
          </div>
        </div>
      </div>

      <div className="student-grid">
        <InventoryTable
          items={items}
          loading={loading}
          searchQuery={searchQuery}
          programFilter={programFilter}
          statusFilter={statusFilter}
          cart={cart}
          onSearchChange={setSearchQuery}
          onProgramChange={setProgramFilter}
          onStatusChange={setStatusFilter}
          onAddToCart={(item) => addItemToCart(item, 1)}
        />

        <BorrowRequestForm
          cart={cart}
          pendingQueueCount={stats?.pending_queue_count ?? 0}
          onOpenQueue={onOpenQueue}
          onOpenTracker={onOpenTracker}
          onQuickAddItem={handleQuickAddItem}
          onUpdateQty={handleUpdateQty}
          onRemoveItem={handleRemoveItem}
          onClearCart={handleClearCart}
          onSubmitted={handleRequestSubmitted}
          onToast={onToast}
        />
      </div>
    </section>
  );
};
