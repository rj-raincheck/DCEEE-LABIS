import React, { useState } from "react";
import type { DashboardStats } from "../../types";

interface AdminKpiBarProps {
  stats: DashboardStats | null;
}

export const AdminKpiBar: React.FC<AdminKpiBarProps> = ({ stats }) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <aside
      className={`kpi-drawer ${expanded ? "is-open" : ""}`}
      style={{
        position: "fixed",
        bottom: "2.25rem",
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 40,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
      }}
    >
      <button
        type="button"
        aria-expanded={expanded}
        aria-label={expanded ? "Collapse stats panel" : "Expand stats panel"}
        onClick={() => setExpanded((prev) => !prev)}
        style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "0.80rem 0.2rem",
        minWidth: "10rem",
        background: "#0f172a",
        color: "#fff",
        border: "none",
        borderRadius: "0.90rem",
        cursor: "pointer",
        fontWeight: 600,
        fontSize: "0.85rem",
        boxShadow: "0 6px 16px rgba(0, 0, 0, 0.12)",
      }}
      >
        {expanded ? "↓ Hide Stats ↓" : "↑ Click to see stats ↑"}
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
        <div style={{ overflow: "hidden" }}>
          <div
            className="kpi-grid kpi-grid--drawer"
            style={{
              display: "flex",
              flexDirection: "row",
              flexWrap: "wrap",
              justifyContent: "center",
              gap: "0.5rem",
              marginTop: "0.4rem",
              padding: "0.75rem",
              background: "#fff",
              border: "1px solid #e2e8f0",
              borderRadius: "0.75rem",
              boxShadow: "0 8px 24px rgba(0, 0, 0, 0.12)",
              transform: expanded ? "translateY(0)" : "translateY(8px)",
              transition: "transform 0.28s ease",
            }}
          >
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
    </aside>
  );
};