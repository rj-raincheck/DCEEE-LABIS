import React from "react";
import type { AuditAction, EquipmentStatus } from "../types";

export const EquipmentStatusBadge: React.FC<{ status: EquipmentStatus }> = ({ status }) => {
  if (status === "Available") {
    return <span className="badge badge-green">Available</span>;
  }
  if (status === "Fully Borrowed") {
    return <span className="badge badge-gold">Fully Borrowed</span>;
  }
  return <span className="badge badge-red">Out of Stock</span>;
};

export const AuditActionBadge: React.FC<{ action: AuditAction }> = ({ action }) => {
  if (action === "APPROVED") return <span className="badge badge-blue">APPROVED</span>;
  if (action === "DENIED") return <span className="badge badge-red">DENIED</span>;
  if (action === "RETURNED") return <span className="badge badge-green">RETURNED</span>;
  return <span className="badge badge-slate">{action}</span>;
};
