import React, { useCallback, useEffect, useState } from "react";
import { api, ApiError, setAdminToken } from "../../services/api";
import type {
  AdminTab,
  AuditActionFilter,
  AuditLogEntry,
  BorrowRequestRecord,
  DashboardStats,
  EquipmentItem,
  ProgramPrefix,
  ToastType,
} from "../../types";
import { ActiveCheckoutsTab } from "./ActiveCheckoutsTab";
import { AdminKpiBar } from "./AdminKpiBar";
import { AuditLogsTab } from "./AuditLogsTab";
import { EquipmentFormModal } from "./EquipmentFormModal";
import { InventoryCrudTab } from "./InventoryCrudTab";
import { PendingQueueTab } from "./PendingQueueTab";
import { ReturnInspectionModal } from "./ReturnInspectionModal";

interface AdminPortalProps {
  onSessionExpired: () => void;
  onDataMutated: () => Promise<void>;
  onToast: (message: string, type?: ToastType) => void;
}

export const AdminPortal: React.FC<AdminPortalProps> = ({
  onSessionExpired,
  onDataMutated,
  onToast,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>("queue");

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [queue, setQueue] = useState<BorrowRequestRecord[]>([]);
  const [checkouts, setCheckouts] = useState<BorrowRequestRecord[]>([]);
  const [inventory, setInventory] = useState<EquipmentItem[]>([]);
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);

  // Filters
  const [checkoutSearch, setCheckoutSearch] = useState("");
  const [invSearch, setInvSearch] = useState("");
  const [invProgram, setInvProgram] = useState<ProgramPrefix>("ALL");
  const [logSearch, setLogSearch] = useState("");
  const [logAction, setLogAction] = useState<AuditActionFilter>("ALL");

  // Modals
  const [returnTarget, setReturnTarget] = useState<BorrowRequestRecord | null>(null);
  const [equipModalOpen, setEquipModalOpen] = useState(false);
  const [editingEquipment, setEditingEquipment] = useState<EquipmentItem | null>(null);

  const refreshAll = useCallback(async () => {
    try {
      const [statsRes, queueRes, checkoutsRes, invRes, logsRes] = await Promise.all([
        api.getAdminStats(),
        api.getQueue(),
        api.getCheckouts(checkoutSearch.trim()),
        api.getInventory({ q: invSearch.trim(), program: invProgram }),
        api.getLogs({ q: logSearch.trim(), action: logAction }),
      ]);

      setStats(statsRes.stats);
      setQueue(queueRes.queue);
      setCheckouts(checkoutsRes.checkouts);
      setInventory(invRes.items);
      setLogs(logsRes.logs);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setAdminToken("");
        onToast("Admin session expired. Please log in again.", "error");
        onSessionExpired();
        return;
      }
      onToast(err instanceof Error ? err.message : "Failed to refresh admin panel.", "error");
    }
  }, [checkoutSearch, invSearch, invProgram, logSearch, logAction, onSessionExpired, onToast]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      refreshAll();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [refreshAll]);

  const handleProcessFront = async (decision: "approve" | "deny") => {
    try {
      const res = await api.processQueue(decision);
      onToast(res.message, decision === "approve" ? "success" : "info");
      await Promise.all([refreshAll(), onDataMutated()]);
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Queue action failed.", "error");
    }
  };

  const handleDeleteEquipment = async (code: string) => {
    if (!window.confirm(`Delete equipment '${code}' from the catalog? This cannot be undone.`)) {
      return;
    }
    try {
      const res = await api.deleteEquipment(code);
      onToast(res.message, "info");
      await Promise.all([refreshAll(), onDataMutated()]);
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Delete failed.", "error");
    }
  };

  const handleExportLogsCsv = () => {
    if (logs.length === 0) {
      onToast("No log records available to export.", "info");
      return;
    }
    const headers = [
      "Log ID",
      "Timestamp",
      "Action",
      "Request ID",
      "Borrower ID",
      "Borrower Name",
      "Items",
      "Notes",
    ];
    const rows = logs.map((l) => [
      l.log_id,
      l.date_logged,
      l.action,
      l.request_id,
      l.borrower_id,
      l.borrower_name,
      (l.items || []).map((i) => `${i.item_id} x${i.quantity}`).join("; "),
      l.notes || "",
    ]);

    const csvContent = [headers, ...rows]
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `dceee-borrow-logs-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="workspace-view">
      <div className="admin-header">
        <div>
          <h2>DCEEE Faculty &amp; Laboratory Administration</h2>
          <p>
            Process borrowing requests, inspect equipment returns, manage catalog, and
            review audit logs.
          </p>
        </div>
        <button type="button" className="btn btn-outline" onClick={refreshAll}>
          Refresh Data
        </button>
      </div>

      <div className="admin-tabs" role="tablist">
        <button
          type="button"
          className={`admin-tab ${activeTab === "queue" ? "active" : ""}`}
          onClick={() => setActiveTab("queue")}
        >
          Pending Requests{" "}
          <span className="count-pill">{stats?.pending_queue_count ?? 0}</span>
        </button>
        <button
          type="button"
          className={`admin-tab ${activeTab === "checkouts" ? "active" : ""}`}
          onClick={() => setActiveTab("checkouts")}
        >
          Active Checkouts{" "}
          <span className="count-pill">{stats?.active_checkouts_count ?? 0}</span>
        </button>
        <button
          type="button"
          className={`admin-tab ${activeTab === "inventory" ? "active" : ""}`}
          onClick={() => setActiveTab("inventory")}
        >
          Inventory Catalog
        </button>
        <button
          type="button"
          className={`admin-tab ${activeTab === "logs" ? "active" : ""}`}
          onClick={() => setActiveTab("logs")}
        >
          Borrow &amp; Return Logs
        </button>
      </div>

      {activeTab === "queue" && (
        <PendingQueueTab queue={queue} onProcessFront={handleProcessFront} />
      )}

      {activeTab === "checkouts" && (
        <ActiveCheckoutsTab
          checkouts={checkouts}
          searchQuery={checkoutSearch}
          onSearchChange={setCheckoutSearch}
          onOpenReturnModal={(checkout) => setReturnTarget(checkout)}
        />
      )}

      {activeTab === "inventory" && (
        <InventoryCrudTab
          items={inventory}
          searchQuery={invSearch}
          programFilter={invProgram}
          onSearchChange={setInvSearch}
          onProgramChange={setInvProgram}
          onAddClick={() => {
            setEditingEquipment(null);
            setEquipModalOpen(true);
          }}
          onEditClick={(item) => {
            setEditingEquipment(item);
            setEquipModalOpen(true);
          }}
          onDeleteClick={handleDeleteEquipment}
        />
      )}

      {activeTab === "logs" && (
        <AuditLogsTab
          logs={logs}
          searchQuery={logSearch}
          actionFilter={logAction}
          onSearchChange={setLogSearch}
          onActionFilterChange={setLogAction}
          onExportCsv={handleExportLogsCsv}
        />
      )}

      <div style={{ marginTop: "1.5rem" }}>
        <AdminKpiBar stats={stats} />
      </div>

      <ReturnInspectionModal
        checkout={returnTarget}
        onClose={() => setReturnTarget(null)}
        onCompleted={async (message) => {
          setReturnTarget(null);
          onToast(message, "success");
          await Promise.all([refreshAll(), onDataMutated()]);
        }}
      />

      <EquipmentFormModal
        open={equipModalOpen}
        editingItem={editingEquipment}
        onClose={() => setEquipModalOpen(false)}
        onSaved={async (message) => {
          setEquipModalOpen(false);
          onToast(message, "success");
          await Promise.all([refreshAll(), onDataMutated()]);
        }}
      />
    </section>
  );
};