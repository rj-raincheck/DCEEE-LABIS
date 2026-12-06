import React from "react";
import type { AuditActionFilter, AuditLogEntry } from "../../types";
import { AuditActionBadge } from "../StatusBadges";

interface AuditLogsTabProps {
  logs: AuditLogEntry[];
  searchQuery: string;
  actionFilter: AuditActionFilter;
  onSearchChange: (value: string) => void;
  onActionFilterChange: (action: AuditActionFilter) => void;
  onExportCsv: () => void;
}

export const AuditLogsTab: React.FC<AuditLogsTabProps> = ({
  logs,
  searchQuery,
  actionFilter,
  onSearchChange,
  onActionFilterChange,
  onExportCsv,
}) => {
  return (
    <div className="card">
      <div className="card-header">
        <div className="card-title-row">
          <h3>Permanent Borrow &amp; Return Audit Logs</h3>
          <button type="button" className="btn btn-outline" onClick={onExportCsv}>
            Export CSV
          </button>
        </div>
        <div className="filter-bar">
          <div className="search-box">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search by Student ID, name, or Request ID..."
            />
          </div>
          <select
            className="select-input"
            value={actionFilter}
            onChange={(e) => onActionFilterChange(e.target.value as AuditActionFilter)}
          >
            <option value="ALL">All Actions</option>
            <option value="APPROVED">Approved</option>
            <option value="DENIED">Denied</option>
            <option value="RETURNED">Returned</option>
          </select>
        </div>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Log ID</th>
              <th>Timestamp</th>
              <th>Action</th>
              <th>Borrower</th>
              <th>Items &amp; Notes</th>
            </tr>
          </thead>
          <tbody>
            {logs.length === 0 ? (
              <tr>
                <td colSpan={5} className="empty-cell">
                  No audit transactions recorded yet.
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.log_id}>
                  <td>
                    <span className="mono">{log.log_id}</span>
                  </td>
                  <td className="muted-text">{log.date_logged}</td>
                  <td>
                    <AuditActionBadge action={log.action} />
                  </td>
                  <td>
                    <strong>{log.borrower_name}</strong>
                    <br />
                    <span className="muted-text mono">{log.borrower_id}</span>
                  </td>
                  <td>
                    <div className="mono" style={{ fontSize: 12 }}>
                      {(log.items || [])
                        .map((i) => `${i.item_id} (x${i.quantity})`)
                        .join(", ")}
                    </div>
                    <div className="muted-text">{log.notes}</div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
