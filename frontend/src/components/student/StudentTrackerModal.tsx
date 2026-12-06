import React, { useState } from "react";
import { api } from "../../services/api";
import type { StudentTrackingResponse } from "../../types";
import { AuditActionBadge } from "../StatusBadges";

interface StudentTrackerModalProps {
  open: boolean;
  onClose: () => void;
}

export const StudentTrackerModal: React.FC<StudentTrackerModalProps> = ({ open, onClose }) => {
  const [studentId, setStudentId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<StudentTrackingResponse | null>(null);

  if (!open) return null;

  const handleSearch = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const sId = studentId.trim();
    if (!sId) return;

    setLoading(true);
    setError("");
    try {
      const data = await api.trackStudent(sId);
      setResult(data);
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : "Failed to search records.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tracker-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card modal-card--lg">
        <div className="modal-header">
          <h3 id="tracker-title">Track Borrowing Status by Student ID</h3>
          <button type="button" className="modal-close" aria-label="Close" onClick={onClose}>
            &times;
          </button>
        </div>

        <div className="modal-body">
          <form className="tracker-search-row" onSubmit={handleSearch}>
            <input
              type="text"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              placeholder="Enter your Student ID (e.g., 251015011)"
              required
            />
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? "Searching..." : "Search Records"}
            </button>
          </form>

          {error && <div className="inline-alert inline-alert--error">{error}</div>}

          {!result && !loading && !error && (
            <p className="muted-text">
              Enter your Student ID to inspect your position in the Pending Queue, Active
              Checkouts, and past History.
            </p>
          )}

          {result && (
            <div className="tracker-results">
              <div className="tracker-group">
                <h4>Pending Request Queue</h4>
                {result.pending_queue.length === 0 ? (
                  <p className="muted-text">No pending requests in queue.</p>
                ) : (
                  result.pending_queue.map((req) => (
                    <div key={req.request_id} className="tracker-card">
                      <div className="card-title-row">
                        <strong>Queue Position #{req.queue_position}</strong>
                        <span className="badge badge-gold">Pending Approval</span>
                      </div>
                      <p className="muted-text">
                        ID: <span className="mono">{req.request_id}</span> &middot; Date:{" "}
                        {req.date_borrowed}
                      </p>
                      <div className="queue-items-chips" style={{ marginTop: 8 }}>
                        {req.requested_items.map((item) => (
                          <span key={item.item_id} className="item-chip">
                            {item.item_id}: {item.item_name} (x{item.quantity})
                          </span>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="tracker-group">
                <h4>Active Checkouts</h4>
                {result.active_checkouts.length === 0 ? (
                  <p className="muted-text">No active checkouts.</p>
                ) : (
                  result.active_checkouts.map((req) => (
                    <div key={req.request_id} className="tracker-card">
                      <div className="card-title-row">
                        <strong>Active Rental ({req.request_id})</strong>
                        <span className="badge badge-blue">Checked Out</span>
                      </div>
                      <div className="queue-items-chips" style={{ marginTop: 8 }}>
                        {req.requested_items.map((item) => (
                          <span key={item.item_id} className="item-chip">
                            {item.item_id}: {item.item_name} (x{item.quantity})
                          </span>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="tracker-group">
                <h4>Transaction History</h4>
                {result.history.length === 0 ? (
                  <p className="muted-text">No past transaction history.</p>
                ) : (
                  result.history.map((log) => (
                    <div key={log.log_id} className="tracker-card">
                      <div className="card-title-row">
                        <span>
                          <strong>{log.log_id}</strong> &middot; {log.date_logged}
                        </span>
                        <AuditActionBadge action={log.action} />
                      </div>
                      <p className="muted-text" style={{ marginTop: 4 }}>
                        {log.notes}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
