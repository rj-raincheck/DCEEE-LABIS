import React, { useState } from "react";
import type { BorrowRequestRecord } from "../../types";

interface PendingQueueTabProps {
  queue: BorrowRequestRecord[];
  onProcessFront: (decision: "approve" | "deny") => Promise<void>;
}

export const PendingQueueTab: React.FC<PendingQueueTabProps> = ({ queue, onProcessFront }) => {
  const [processing, setProcessing] = useState(false);

  const handleDecision = async (decision: "approve" | "deny") => {
    setProcessing(true);
    try {
      await onProcessFront(decision);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="card">
      <div className="card-header">
        <div className="card-title-row">
          <h3>Pending Borrowing Queue (Strict FIFO Order)</h3>
          <span className="muted-text">
            Only Position #1 (Front of Queue) can be dequeued via Approve or Deny.
          </span>
        </div>
      </div>

      <div className="card-body queue-cards-list">
        {queue.length === 0 ? (
          <div className="empty-state">No pending borrowing requests in the FIFO queue.</div>
        ) : (
          queue.map((req, idx) => {
            const isFront = idx === 0;
            return (
              <div
                key={req.request_id}
                className={`queue-card ${isFront ? "queue-card--front" : ""}`}
              >
                <div className="queue-card-top">
                  <div>
                    <span className="queue-pos-pill">
                      {isFront
                        ? "FRONT OF QUEUE (#1) · READY TO DEQUEUE"
                        : `Queue Position #${req.queue_position ?? idx + 1}`}
                    </span>
                    <h4 style={{ marginTop: 8, fontSize: 15 }}>
                      {req.borrower_name}{" "}
                      <span className="code-tag" style={{ marginLeft: 6 }}>
                        {req.borrower_id}
                      </span>
                    </h4>
                  </div>
                  <div className="text-right muted-text">
                    <div className="mono">{req.request_id}</div>
                    <div>
                      Intended: {req.intended_borrow_date} {req.intended_borrow_time}
                    </div>
                  </div>
                </div>

                <div className="queue-items-chips">
                  {req.requested_items.map((item) => (
                    <span key={item.item_id} className="item-chip">
                      <strong className="mono">{item.item_id}</strong> {item.item_name} &times;{" "}
                      <strong>{item.quantity}</strong>
                    </span>
                  ))}
                </div>

                {isFront ? (
                  <div className="queue-actions">
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={processing}
                      onClick={() => handleDecision("approve")}
                    >
                      Approve &amp; Dequeue to Active Checkouts
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger-outline"
                      disabled={processing}
                      onClick={() => handleDecision("deny")}
                    >
                      Deny &amp; Release Reserved Stock
                    </button>
                  </div>
                ) : (
                  <div className="muted-text" style={{ fontSize: 12 }}>
                    Waiting behind Position #1 (Strict FIFO enforcement).
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
