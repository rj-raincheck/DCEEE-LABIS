import React, { useState } from "react";
import { api } from "../../services/api";
import type { CartItem, EquipmentItem, ToastType } from "../../types";

interface BorrowRequestFormProps {
  cart: CartItem[];
  pendingQueueCount: number;
  onOpenQueue: () => void;
  onOpenTracker: () => void;
  onQuickAddItem: (item: EquipmentItem, qty: number) => void;
  onUpdateQty: (itemCode: string, delta: number) => void;
  onRemoveItem: (itemCode: string) => void;
  onClearCart: () => void;
  onSubmitted: () => Promise<void>;
  onToast: (message: string, type?: ToastType) => void;
}

function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getCurrentTimeString(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

export const BorrowRequestForm: React.FC<BorrowRequestFormProps> = ({
  cart,
  pendingQueueCount,
  onOpenQueue,
  onOpenTracker,
  onQuickAddItem,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onSubmitted,
  onToast,
}) => {
  const [borrowerId, setBorrowerId] = useState("");
  const [borrowerName, setBorrowerName] = useState("");
  const [borrowDate, setBorrowDate] = useState(getTodayDateString);
  const [borrowTime, setBorrowTime] = useState(getCurrentTimeString);

  const [quickCode, setQuickCode] = useState("");
  const [quickQty, setQuickQty] = useState("1");

  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const totalUnits = cart.reduce((sum, item) => sum + item.quantity, 0);
  const todayString = getTodayDateString();

  const handleQuickAdd = async () => {
    const code = quickCode.trim().toUpperCase();
    const qty = parseInt(quickQty, 10) || 1;
    if (!code) {
      onToast("Enter an Item Code (e.g., EE-01) first.", "error");
      return;
    }

    try {
      const res = await api.lookupItem(code);
      onQuickAddItem(res.item, qty);
      setQuickCode("");
      setQuickQty("1");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Item lookup failed.";
      onToast(message, "error");
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError("");

    const trimmedId = borrowerId.trim();
    const trimmedName = borrowerName.trim();
    const currentToday = getTodayDateString();

    if (!trimmedId || !trimmedName) {
      setFormError("Please provide both your Student Number and Full Name.");
      return;
    }
    if (!borrowDate || borrowDate < currentToday) {
      setFormError("Intended borrow date cannot be in the past.");
      return;
    }
    if (borrowDate === currentToday && borrowTime < getCurrentTimeString()) {
      setFormError("Intended borrow time cannot be in the past for today's date.");
      return;
    }
    if (cart.length === 0) {
      setFormError("Your request cart is empty. Add at least one available equipment item.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.submitBorrowRequest({
        borrower_id: trimmedId,
        borrower_name: trimmedName,
        intended_borrow_date: borrowDate,
        intended_borrow_time: borrowTime,
        items: cart.map((c) => ({ item_id: c.item_id, quantity: c.quantity })),
      });

      onClearCart();
      setBorrowerId("");
      setBorrowerName("");
      setBorrowDate(getTodayDateString());
      setBorrowTime(getCurrentTimeString());
      await onSubmitted();
      onToast(res.message, "success");
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to submit borrow request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <aside className="borrow-sidebar">
      <div className="card borrow-card">
        <div className="card-header borrow-card-header">
          <div>
            <h3>Request Form</h3>
            <p className="muted-text">
              Fill out your credentials and select an equipment to borrow!
            </p>
          </div>
          <span className="badge badge-green">
            {cart.length} item{cart.length === 1 ? "" : "s"} ({totalUnits} units)
          </span>
        </div>

        <form className="card-body" onSubmit={handleSubmit} noValidate>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="borrower-id">
                Student Number <span className="req">*</span>
              </label>
              <input
                type="text"
                id="borrower-id"
                value={borrowerId}
                onChange={(e) => setBorrowerId(e.target.value)}
                placeholder="e.g., 251015067"
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="borrower-name">
                Full Name <span className="req">*</span>
              </label>
              <input
                type="text"
                id="borrower-name"
                value={borrowerName}
                onChange={(e) => setBorrowerName(e.target.value)}
                placeholder="e.g., Cloud Benedict A. Zamudio"
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="borrow-date">
                Intended Date <span className="req">*</span>
              </label>
              <input
                type="date"
                id="borrow-date"
                value={borrowDate}
                min={todayString}
                onChange={(e) => setBorrowDate(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="borrow-time">
                Intended Time <span className="req">*</span>
              </label>
              <input
                type="time"
                id="borrow-time"
                value={borrowTime}
                min={borrowDate === todayString ? getCurrentTimeString() : undefined}
                onChange={(e) => setBorrowTime(e.target.value)}
                required
              />
            </div>
          </div>

          {/* Quick Code Add (Hash Table O(1) Direct Lookup) */}
          <div className="quick-add-box">
            <label htmlFor="quick-code-input">Quick Add by Item Code</label>
            <div className="quick-add-row">
              <input
                type="text"
                id="quick-code-input"
                className="mono-input"
                value={quickCode}
                onChange={(e) => setQuickCode(e.target.value)}
                placeholder="e.g., EE-02"
              />
              <input
                type="number"
                id="quick-qty-input"
                min={1}
                value={quickQty}
                onChange={(e) => setQuickQty(e.target.value)}
                aria-label="Quantity"
                className="qty-input"
              />
              <button type="button" className="btn btn-secondary" onClick={handleQuickAdd}>
                Add
              </button>
            </div>
          </div>

          {/* Selected Equipment Cart */}
          <div className="cart-section">
            <div className="cart-header">
              <h4>Selected Equipment Cart</h4>
              {cart.length > 0 && (
                <button type="button" className="link-btn" onClick={onClearCart}>
                  Clear Cart
                </button>
              )}
            </div>

            <div className="cart-list">
              {cart.length === 0 ? (
                <div className="cart-empty">
                  <p>No equipment selected yet. Click <strong>+ Add</strong> on any available item from
                  the catalog.</p>
                </div>
              ) : (
                cart.map((entry) => (
                  <div key={entry.item_id} className="cart-item">
                    <div className="cart-item-info">
                      <strong>{entry.name}</strong>
                      <span className="mono">{entry.item_id}</span>
                    </div>
                    <div className="qty-stepper">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => onUpdateQty(entry.item_id, -1)}
                      >
                        &minus;
                      </button>
                      <span>{entry.quantity}</span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() => onUpdateQty(entry.item_id, 1)}
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      className="link-btn"
                      onClick={() => onRemoveItem(entry.item_id)}
                    >
                      Remove
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {formError && (
            <div className="inline-alert inline-alert--error" role="alert">
              {formError}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="btn btn-primary btn-block btn-lg"
          >
            {submitting ? "Submitting Request..." : "Confirm"}
          </button>
        </form>
      </div>

      <div className="borrow-request-actions">
        <button type="button" className="btn btn-outline-2" onClick={onOpenQueue}>
          <svg
            className="icon-sm"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <line x1="8" y1="6" x2="21" y2="6" />
            <line x1="8" y1="12" x2="21" y2="12" />
            <line x1="8" y1="18" x2="21" y2="18" />
            <circle cx="4" cy="6" r="1" fill="currentColor" />
            <circle cx="4" cy="12" r="1" fill="currentColor" />
            <circle cx="4" cy="18" r="1" fill="currentColor" />
          </svg>
          <span>View Queue</span>
          <span className="count-pill">{pendingQueueCount}</span>
        </button>
        <button type="button" className="btn btn-outline-2" onClick={onOpenTracker}>
          <svg
            className="icon-sm"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <span>Track My Request</span>
        </button>
      </div>
    </aside>
  );
};