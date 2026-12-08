import React, { useEffect, useState } from "react";
import { api } from "../../services/api";
import type { BorrowRequestRecord } from "../../types";

interface LiveQueueModalProps {
  open: boolean;
  onClose: () => void;
}

const censorStudentId = (studentId: string) =>
  `${"•".repeat(Math.max(0, studentId.length - 2))}${studentId.slice(-2)}`;

export const LiveQueueModal: React.FC<LiveQueueModalProps> = ({ open, onClose }) => {
  const [queue, setQueue] = useState<BorrowRequestRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    setError("");
    api
      .getQueue()
      .then((res) => {
        if (active) setQueue(res.queue);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load queue.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="queue-viewer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card modal-card--lg">
        <div className="modal-header">
          <h3 id="queue-viewer-title">Request Queue</h3>
          <button type="button" className="modal-close" aria-label="Close" onClick={onClose}>
            &times;
          </button>
        </div>

        <div className="modal-body">
          {loading ? (
            <p className="muted-text">Loading live queue...</p>
          ) : error ? (
            <div className="inline-alert inline-alert--error">{error}</div>
          ) : queue.length === 0 ? (
            <div className="empty-state">The borrowing queue is currently empty.</div>
          ) : (
            queue.map((req) => (
              <div key={req.request_id} className="tracker-card">
                <div className="card-title-row">
                  <strong>
                    #{req.queue_position} &middot; {req.borrower_name} (
                    <span className="mono">{censorStudentId(req.borrower_id)}</span>)
                  </strong>
                  <span
                    className={`badge ${
                      req.queue_position === 1 ? "badge-green" : "badge-slate"
                    }`}
                  >
                    {req.queue_position === 1
                      ? "Next in Line (Front)"
                      : `Position #${req.queue_position}`}
                  </span>
                </div>
                <p className="muted-text" style={{ margin: "6px 0" }}>
                  Request ID: <span className="mono">{req.request_id}</span> &middot; Date:{" "}
                  {req.intended_borrow_date} {req.intended_borrow_time}
                </p>
                <div className="queue-items-chips">
                  {req.requested_items.map((item) => (
                    <span key={item.item_id} className="item-chip">
                      <span className="mono">{item.item_id} | </span> {item.item_name} (x
                      {item.quantity})
                    </span>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
