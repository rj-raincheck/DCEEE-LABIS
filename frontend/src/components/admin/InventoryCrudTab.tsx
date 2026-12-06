import React from "react";
import type { EquipmentItem, ProgramPrefix } from "../../types";
import { EquipmentStatusBadge } from "../StatusBadges";

interface InventoryCrudTabProps {
  items: EquipmentItem[];
  searchQuery: string;
  programFilter: ProgramPrefix;
  onSearchChange: (value: string) => void;
  onProgramChange: (program: ProgramPrefix) => void;
  onAddClick: () => void;
  onEditClick: (item: EquipmentItem) => void;
  onDeleteClick: (itemCode: string) => void;
}

const compareItemCodes = (a: EquipmentItem, b: EquipmentItem) =>
  a.item_code.localeCompare(b.item_code, undefined, {
    numeric: true,
    sensitivity: "base",
  });

export const InventoryCrudTab: React.FC<InventoryCrudTabProps> = ({
  items,
  searchQuery,
  programFilter,
  onSearchChange,
  onProgramChange,
  onAddClick,
  onEditClick,
  onDeleteClick,
}) => {
  const sortedItems = [...items].sort(compareItemCodes);

  return (
    <div className="card">
      <div className="card-header">
        <div className="card-title-row">
          <h3>Equipment Catalog Management</h3>
          <button type="button" className="btn link-btn no-expand" onClick={onAddClick}>
            + Add New Equipment
          </button>
        </div>
        <div className="filter-bar">
          <div className="search-box">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search item code or equipment name..."
            />
          </div>
          <select
            className="select-input"
            value={programFilter}
            onChange={(e) => onProgramChange(e.target.value as ProgramPrefix)}
          >
            <option value="ALL">All Programs</option>
            <option value="EE">BS EE</option>
            <option value="CPE">BSCPE</option>
            <option value="ECE">BS ECE</option>
          </select>
        </div>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: 100 }}>Code</th>
              <th>Equipment Name &amp; Specifications</th>
              <th className="num-col">Stock</th>
              <th className="num-col">Borrowed</th>
              <th className="num-col">Damaged</th>
              <th className="num-col">Free</th>
              <th>Status</th>
              <th className="text-right" style={{ width: 150 }}>
                Manage
              </th>
            </tr>
          </thead>
          <tbody>
            {sortedItems.length === 0 ? (
              <tr>
                <td colSpan={8} className="empty-cell">
                  No inventory items match the filter.
                </td>
              </tr>
            ) : (
              sortedItems.map((item) => (
                <tr key={item.item_code}>
                  <td>
                    <span className="code-tag">{item.item_code}</span>
                  </td>
                  <td className="item-name-cell">
                    <strong>{item.name}</strong>
                    <span>{item.specifications}</span>
                  </td>
                  <td className="num-col">{item.available_quantity}</td>
                  <td className="num-col">{item.borrowed_quantity}</td>
                  <td className="num-col">{item.damaged_quantity}</td>
                  <td className="num-col">
                    <strong>{item.free_quantity}</strong>
                  </td>
                  <td>
                    <EquipmentStatusBadge status={item.status} />
                  </td>
                  <td className="text-right">
                    <div className="action-btn-group">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline"
                        onClick={() => onEditClick(item)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-danger-outline"
                        onClick={() => onDeleteClick(item.item_code)}
                      >
                        Delete
                      </button>
                    </div>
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