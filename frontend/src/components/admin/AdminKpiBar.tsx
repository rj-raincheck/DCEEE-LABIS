import React from "react";
import type { DashboardStats } from "../../types";

interface AdminKpiBarProps {
  stats: DashboardStats | null;
}

export const AdminKpiBar: React.FC<AdminKpiBarProps> = ({ stats }) => {
  return (
    <>
      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">Equipment Types</span>
          <strong>{stats?.total_equipment_types ?? 0}</strong>
          <span className="kpi-sub">Hash Table Keys</span>
        </div>
        <div className="kpi-card kpi-card--green">
          <span className="kpi-label">Available Units</span>
          <strong>{stats?.available_units ?? 0}</strong>
          <span className="kpi-sub">Ready for Borrowing</span>
        </div>
        <div className="kpi-card kpi-card--gold">
          <span className="kpi-label">Pending Queue</span>
          <strong>{stats?.pending_queue_count ?? 0}</strong>
          <span className="kpi-sub">FIFO Deque Entries</span>
        </div>
        <div className="kpi-card kpi-card--blue">
          <span className="kpi-label">Active Checkouts</span>
          <strong>{stats?.active_checkouts_count ?? 0}</strong>
          <span className="kpi-sub">Currently Checked Out</span>
        </div>
        <div className="kpi-card kpi-card--red">
          <span className="kpi-label">Damaged Units</span>
          <strong>{stats?.damaged_units ?? 0}</strong>
          <span className="kpi-sub">Logged on Return</span>
        </div>
      </div>

      {/* Live CPEN60 Data Structure Inspector Strip */}
      <div className="adt-strip">
        <div className="adt-item">
          <span className="adt-badge">Hash Table</span>
          <span>
            Catalog: <strong>{stats?.total_equipment_types ?? 0}</strong> records &middot; Lookup{" "}
            <code>O(1)</code>
          </span>
        </div>
        <div className="adt-item">
          <span className="adt-badge">Queue (deque)</span>
          <span>
            Front: <code>{stats?.front_of_queue_id ?? "EMPTY"}</code> &middot; Dequeue{" "}
            <code>O(1)</code>
          </span>
        </div>
        <div className="adt-item">
          <span className="adt-badge">Arrays (list)</span>
          <span>
            Active: <strong>{stats?.active_checkouts_count ?? 0}</strong> &middot; Audit Logs:{" "}
            <strong>{stats?.borrow_logs_count ?? 0}</strong>
          </span>
        </div>
      </div>
    </>
  );
};
