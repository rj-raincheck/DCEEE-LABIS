import React from "react";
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
  const statusClass =
    dbMode === "firebase_firestore"
      ? "status-chip status-chip--live"
      : dbMode === "local_fallback"
      ? "status-chip status-chip--local"
      : "status-chip status-chip--muted";

  const statusLabel =
    dbMode === "firebase_firestore"
      ? "Firebase Firestore (Live)"
      : dbMode === "local_fallback"
      ? "Local Fallback DB"
      : "Connecting...";

  return (
    <header className="navbar">
      <div className="navbar-inner container">
        <div className="brand">
          <div className="brand-emblem" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path
                d="M9 3h6M10 3v5.5L5.2 17.6A2 2 0 0 0 7 20.5h10a2 2 0 0 0 1.8-2.9L14 8.5V3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path d="M7.5 15h9" strokeLinecap="round" />
            </svg>
          </div>
          <div className="brand-text">
            <h1>DCEEE Laboratory System</h1>
            <p>Cavite State University &middot; CEIT Inventory &amp; Borrowing</p>
          </div>
        </div>

        <div className="nav-actions">
          <span className={statusClass} title={dbMessage}>
            <span className="status-dot" />
            <span>{statusLabel}</span>
          </span>

          {view === "student" ? (
            <div className="nav-group">
              <button type="button" className="btn btn-ghost" onClick={onOpenQueue}>
                <span>Live Queue</span>
                <span className="count-pill">{pendingQueueCount}</span>
              </button>
              <button type="button" className="btn btn-outline" onClick={onOpenTracker}>
                Track My Request
              </button>
              <button type="button" className="btn btn-primary" onClick={onAdminLoginClick}>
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
              <span className="admin-role-badge">DCEEE Admin Mode</span>
              <button type="button" className="btn btn-outline" onClick={onBackToStudent}>
                Student View
              </button>
              <button type="button" className="btn btn-danger-outline" onClick={onAdminLogout}>
                Lock &amp; Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
