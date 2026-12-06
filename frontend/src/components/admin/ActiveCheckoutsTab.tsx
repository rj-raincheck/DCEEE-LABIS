import React from "react";
import type { BorrowRequestRecord } from "../../types";

interface ActiveCheckoutsTabProps {
  checkouts: BorrowRequestRecord[];
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onOpenReturnModal: (checkout: BorrowRequestRecord) => void;
}

export const ActiveCheckoutsTab: React.FC<ActiveCheckoutsTabProps> = ({
  checkouts,
  searchQuery,
  onSearchChange,
  onOpenReturnModal,
}) => {
  return (
    <div className="card">
      <div className="card-header">
        <div className="card-title-row">
          <h3>Active Checkouts (To Return)</h3>
          <div className="search-box search-box--compact">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Filter by Student ID or name..."
            />
          </div>
        </div>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Request ID</th>
              <th>Borrower</th>
              <th>Schedule</th>
              <th>Checked-Out Equipment</th>
              <th className="text-right">Return Action</th>
            </tr>
          </thead>
          <tbody>
            {checkouts.length === 0 ? (
              <tr>
                <td colSpan={5} className="empty-cell">
                  No active checkouts found.
                </td>
              </tr>
            ) : (
              checkouts.map((req) => (
                <tr key={req.request_id}>
                  <td>
                    <span className="mono">{req.request_id}</span>
                  </td>
                  <td>
                    <strong>{req.borrower_name}</strong>
                    <br />
                    <span className="muted-text mono">{req.borrower_id}</span>
                  </td>
                  <td>
                    {req.intended_borrow_date}
                    <br />
                    <span className="muted-text">{req.intended_borrow_time}</span>
                  </td>
                  <td>
                    <div className="queue-items-chips">
                      {req.requested_items.map((item) => (
                        <span key={item.item_id} className="item-chip">
                          <span className="mono">{item.item_id}</span> {item.item_name} (x
                          {item.quantity})
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="text-right">
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      onClick={() => onOpenReturnModal(req)}
                    >
                      Process Return
                    </button>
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
