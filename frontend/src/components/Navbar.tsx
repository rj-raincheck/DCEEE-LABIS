import React from "react";
import labisLogo from "../../images/labis-logo.svg";
import type { ViewMode } from "../types";
interface NavbarProps {
  view: ViewMode;
  dbMode: "firebase_firestore" | "local_fallback" | "memory" | "connecting";
  dbMessage: string;
  pendingQueueCount: number;
  onOpenQueue: () => void;
  onOpenTracker: () => void;
  onAdminLoginClick: () => void;
  onBackToStudent: () => void;
  onAdminLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  view,
  dbMode,
  dbMessage,
  pendingQueueCount,
  onOpenQueue,
  onOpenTracker,
  onAdminLoginClick,
  onBackToStudent,
  onAdminLogout,
}) => {
  return (
    <header className="navbar">
      <div className="navbar-inner container">
        <div className="brand">
          <img src={labisLogo} alt="DCEEE LABIS logo" className="brand-logo" />
          <div className="brand-text">
            <h1>DCEEE LABIS v1.4.1</h1>
            <p>Laboratory Inventory System</p>
          </div>
        </div>

        <div className="nav-actions">
          {view === "student" ? (
            <div className="nav-group">
              <button type="button" className="btn btn-outline-2" onClick={onOpenQueue}>
                <span>View Live Queue</span>
                <span className="count-pill">{pendingQueueCount}</span>
              </button>
              <button type="button" className="btn btn-outline-2" onClick={onOpenTracker}>
                Track My Request
              </button>
              <button type="button" className="btn btn-login" onClick={onAdminLoginClick}>
                <svg
                  className="icon-sm"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
                <span>Admin Login</span>
              </button>
            </div>
          ) : (
            <div className="nav-group">
              <span className="admin-role-badge">LABIS Admin Mode</span>
              <button type="button" className="btn btn-outline" onClick={onBackToStudent}>
                Student View
              </button>
              <button type="button" className="btn btn-danger" onClick={onAdminLogout}>
                Lock &amp; Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
