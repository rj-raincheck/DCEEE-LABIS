import React, { useState } from "react";
import type { DashboardStats } from "../../types";

interface AdminKpiBarProps {
  stats: DashboardStats | null;
}

export const AdminKpiBar: React.FC<AdminKpiBarProps> = ({ stats }) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className={`kpi-drawer ${expanded ? "is-open" : ""}`}>
      <button
        type="button"
        className="kpi-drawer-button"
        aria-expanded={expanded}
        aria-label={expanded ? "Collapse stats panel" : "Expand stats panel"}
        onClick={() => setExpanded((prev) => !prev)}
      >
        <svg
          className="icon-sm"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
        </svg>
        <span>{expanded ? "Hide Stats" : "Show Stats"}</span>
      </button>

      <div
        style={{
          display: "grid",
          gridTemplateRows: expanded ? "1fr" : "0fr",
          opacity: expanded ? 1 : 0,
          transition: "grid-template-rows 0.28s ease, opacity 0.22s ease",
          width: "100%",
          pointerEvents: expanded ? "auto" : "none",
        }}
      >
        <div className="kpi-drawer-clip">
          <div className={`kpi-grid kpi-grid-drawer ${expanded ? "is-expanded" : ""}`}>
            <div className="kpi-card">
              <span className="kpi-label">Equipment Types</span>
              <strong>{stats?.total_equipment_types ?? 0}</strong>
            </div>
            <div className="kpi-card kpi-card--green">
              <span className="kpi-label">Available Units</span>
              <strong>{stats?.available_units ?? 0}</strong>
            </div>
            <div className="kpi-card kpi-card--gold">
              <span className="kpi-label">Pending Queue</span>
              <strong>{stats?.pending_queue_count ?? 0}</strong>
            </div>
            <div className="kpi-card kpi-card--blue">
              <span className="kpi-label">Active Checkouts</span>
              <strong>{stats?.active_checkouts_count ?? 0}</strong>
            </div>
            <div className="kpi-card kpi-card--red">
              <span className="kpi-label">Damaged Units</span>
              <strong>{stats?.damaged_units ?? 0}</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};