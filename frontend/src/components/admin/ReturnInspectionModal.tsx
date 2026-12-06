import React, { useEffect, useState } from "react";
import { api } from "../../services/api";
import type { BorrowRequestRecord } from "../../types";

interface ReturnInspectionModalProps {
  checkout: BorrowRequestRecord | null;
  onClose: () => void;
  onCompleted: (message: string) => Promise<void>;
}

export const ReturnInspectionModal: React.FC<ReturnInspectionModalProps> = ({
  checkout,
  onClose,
  onCompleted,
}) => {
  const [damageMap, setDamageMap] = useState<Record<string, number>>({});
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (checkout) {
      const initial: Record<string, number> = {};
      checkout.requested_items.forEach((item) => {
        initial[item.item_id] = 0;
      });
      setDamageMap(initial);
      setError("");
    }
  }, [checkout]);

  if (!checkout) return null;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    const damaged_items: Record<string, number> = {};
    Object.entries(damageMap).forEach(([code, qty]) => {
      if (qty > 0) damaged_items[code] = qty;
    });

    try {
      const res = await api.processReturn({
        borrower_id: checkout.borrower_id,
        request_id: checkout.request_id,
        damaged_items,
      });
      await onCompleted(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to process return.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="return-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card modal-card--md">
        <div className="modal-header">
          <h3 id="return-modal-title">Process Equipment Return &amp; Condition Check</h3>
          <button type="button" className="modal-close" aria-label="Close" onClick={onClose}>
            &times;
          </button>
        </div>

        <form className="modal-body" onSubmit={handleSubmit}>
          <div className="summary-banner">
            <strong>{checkout.borrower_name}</strong> (
            <span className="mono">{checkout.borrower_id}</span>) &middot; Request{" "}
            <span className="mono">{checkout.request_id}</span>
          </div>
          <p className="muted-text">
            Specify the number of damaged units (if any) for each returned equipment item. Leave at
            0 if all units are in good condition.
          </p>

          <div className="return-items-list">
            {checkout.requested_items.map((item) => (
              <div key={item.item_id} className="return-item-row">
                <div>
                  <span className="code-tag">{item.item_id}</span>
                  <strong style={{ marginLeft: 6 }}>{item.item_name}</strong>
                  <div className="muted-text">Checked out: {item.quantity} unit(s)</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <label className="muted-text" style={{ display: "block", fontSize: 11.5 }}>
                    Damaged Qty (0&ndash;{item.quantity})
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={item.quantity}
                    value={damageMap[item.item_id] ?? 0}
                    onChange={(e) =>
                      setDamageMap((prev) => ({
                        ...prev,
                        [item.item_id]: parseInt(e.target.value, 10) || 0,
                      }))
                    }
                  />
                </div>
              </div>
            ))}
          </div>

          {error && <div className="inline-alert inline-alert--error">{error}</div>}

          <div className="modal-actions">
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Processing..." : "Complete Return & Restore Stock"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
