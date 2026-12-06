import React from "react";
import type {
  CartItem,
  EquipmentItem,
  EquipmentStatusFilter,
  ProgramPrefix,
} from "../../types";
import { EquipmentStatusBadge } from "../StatusBadges";

interface InventoryTableProps {
  items: EquipmentItem[];
  loading: boolean;
  exactO1Match: boolean;
  searchQuery: string;
  programFilter: ProgramPrefix;
  statusFilter: EquipmentStatusFilter;
  cart: CartItem[];
  onSearchChange: (value: string) => void;
  onProgramChange: (program: ProgramPrefix) => void;
  onStatusChange: (status: EquipmentStatusFilter) => void;
  onAddToCart: (item: EquipmentItem) => void;
}

const PROGRAM_TABS: Array<{ value: ProgramPrefix; label: string }> = [
  { value: "ALL", label: "All Programs" },
  { value: "EE", label: "BS EE" },
  { value: "CPE", label: "BS CPE" },
  { value: "ECE", label: "BS ECE" },
];

const compareItemCodes = (a: EquipmentItem, b: EquipmentItem) =>
  a.item_code.localeCompare(b.item_code, undefined, {
    numeric: true,
    sensitivity: "base",
  });

export const InventoryTable: React.FC<InventoryTableProps> = ({
  items,
  loading,
  exactO1Match,
  searchQuery,
  programFilter,
  statusFilter,
  cart,
  onSearchChange,
  onProgramChange,
  onStatusChange,
  onAddToCart,
}) => {
  const sortedItems = [...items].sort(compareItemCodes);

  return (
    <div className="card borrow-card">
      <div className="card-header">
        <div className="card-title-row">
          <h3>Laboratory Inventory</h3>
        </div>

        <div className="filter-bar">
          <div className="search-box">
            <svg
              className="search-icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search by Item Code (e.g., EE-01, CPE-15) or equipment name..."
              autoComplete="off"
            />
          </div>

          <select
            className="select-input"
            aria-label="Filter by availability"
            value={statusFilter}
            onChange={(e) => onStatusChange(e.target.value as EquipmentStatusFilter)}
          >
            <option value="ALL">All Statuses</option>
            <option value="Available">Available</option>
            <option value="Fully Borrowed">Fully Borrowed</option>
            <option value="Out of Stock">Out of Stock</option>
          </select>
        </div>

        <div className="program-tabs" role="tablist" aria-label="Filter by academic program">
          {PROGRAM_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              className={`tab-pill ${programFilter === tab.value ? "active" : ""}`}
              onClick={() => onProgramChange(tab.value)}
            >
              {tab.label}
            </button>
          ))}
          <span className="catalog-count">
            Showing {sortedItems.length} item{sortedItems.length === 1 ? "" : "s"}
          </span>
        </div>
      </div>

      <div className="table-wrap catalog-table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: 105 }}>Code</th>
              <th>Equipment Name &amp; Specs</th>
              <th className="num-col" style={{ width: 72 }}>
                Total
              </th>
              <th className="num-col" style={{ width: 72 }}>
                Free
              </th>
              <th style={{ width: 126 }}>Status</th>
              <th style={{ width: 96 }} className="text-right">
                Action
              </th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="empty-cell">
                  Loading laboratory equipment catalog...
                </td>
              </tr>
            ) : sortedItems.length === 0 ? (
              <tr>
                <td colSpan={6} className="empty-cell">
                  No matching laboratory equipment found.
                </td>
              </tr>
            ) : (
              sortedItems.map((item) => {
                const canAdd = item.free_quantity > 0;
                const inCart = cart.find((c) => c.item_id === item.item_code);
                const btnLabel = inCart ? `+ Add (${inCart.quantity})` : "+ Add";
                return (
                  <tr key={item.item_code}>
                    <td>
                      <span className="code-tag">{item.item_code}</span>
                    </td>
                    <td className="item-name-cell">
                      <strong>{item.name}</strong>
                      <span>{item.specifications}</span>
                    </td>
                    <td className="num-col">{item.available_quantity}</td>
                    <td className="num-col">
                      <strong>{item.free_quantity}</strong>
                    </td>
                    <td>
                      <EquipmentStatusBadge status={item.status} />
                    </td>
                    <td className="text-right">
                      <button
                        type="button"
                        className={`btn btn-sm ${canAdd ? "btn-outline" : "btn-ghost"}`}
                        disabled={!canAdd}
                        onClick={() => onAddToCart(item)}
                      >
                        {btnLabel}
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};