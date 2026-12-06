import React, { useCallback, useEffect, useRef, useState } from "react";
import { AdminLoginModal } from "./components/admin/AdminLoginModal";
import { AdminPortal } from "./components/admin/AdminPortal";
import { Navbar } from "./components/Navbar";
import { LiveQueueModal } from "./components/student/LiveQueueModal";
import { StudentPortal } from "./components/student/StudentPortal";
import { StudentTrackerModal } from "./components/student/StudentTrackerModal";
import { ToastStack } from "./components/ToastStack";
import { api, getAdminToken, setAdminToken } from "./services/api";
import type { DashboardStats, ToastMessage, ToastType, ViewMode } from "./types";

export const App: React.FC = () => {
  const [view, setView] = useState<ViewMode>("student");
  const [dbMode, setDbMode] = useState<
    "firebase_firestore" | "local_fallback" | "memory" | "connecting"
  >("connecting");
  const [dbMessage, setDbMessage] = useState("Connecting to backend...");
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Modals
  const [adminLoginOpen, setAdminLoginOpen] = useState(false);
  const [queueModalOpen, setQueueModalOpen] = useState(false);
  const [trackerModalOpen, setTrackerModalOpen] = useState(false);

  // Toast Stack
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastIdRef = useRef(0);

  const pushToast = useCallback((message: string, type: ToastType = "info") => {
    const id = ++toastIdRef.current;
    setToasts((prev) => [...prev, { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const fetchSystemStatus = useCallback(async () => {
    try {
      const res = await api.getSystemStatus();
      setDbMode(res.database_mode);
      setDbMessage(res.database_message);
      setStats(res.stats);
    } catch (err) {
      setDbMode("memory");
      setDbMessage("Backend unreachable — verify Flask is running on port 5000.");
      pushToast(
        err instanceof Error ? err.message : "Could not connect to Python backend.",
        "error"
      );
    }
  }, [pushToast]);

  useEffect(() => {
    fetchSystemStatus();
  }, [fetchSystemStatus]);

  // Close open modals on Escape key
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAdminLoginOpen(false);
        setQueueModalOpen(false);
        setTrackerModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleAdminLoginClick = () => {
    if (getAdminToken()) {
      setView("admin");
    } else {
      setAdminLoginOpen(true);
    }
  };

  const handleAdminLogout = async () => {
    try {
      await api.adminLogout();
    } catch {
      // Ignore network errors on logout
    }
    setAdminToken("");
    setView("student");
    pushToast("Admin portal locked.", "info");
    await fetchSystemStatus();
    setRefreshTrigger((n) => n + 1);
  };

  const handleDataMutated = useCallback(async () => {
    await fetchSystemStatus();
    setRefreshTrigger((n) => n + 1);
  }, [fetchSystemStatus]);

  return (
    <div className={`app-shell app-shell--${view}`}>
      <Navbar
        view={view}
        dbMode={dbMode}
        dbMessage={dbMessage}
        pendingQueueCount={stats?.pending_queue_count ?? 0}
        onOpenQueue={() => setQueueModalOpen(true)}
        onOpenTracker={() => setTrackerModalOpen(true)}
        onAdminLoginClick={handleAdminLoginClick}
        onBackToStudent={() => {
          setView("student");
          fetchSystemStatus();
          setRefreshTrigger((n) => n + 1);
        }}
        onAdminLogout={handleAdminLogout}
      />

      <main className="main-content container">
        {view === "student" ? (
          <StudentPortal
            stats={stats}
            refreshTrigger={refreshTrigger}
            onRefreshSystemStatus={fetchSystemStatus}
            onToast={pushToast}
          />
        ) : (
          <AdminPortal
            onSessionExpired={() => setView("student")}
            onDataMutated={handleDataMutated}
            onToast={pushToast}
          />
        )}
      </main>

      <AdminLoginModal
        open={adminLoginOpen}
        onClose={() => setAdminLoginOpen(false)}
        onSuccess={() => {
          setAdminLoginOpen(false);
          pushToast("Administrator access granted.", "success");
          setView("admin");
        }}
      />

      <LiveQueueModal open={queueModalOpen} onClose={() => setQueueModalOpen(false)} />

      <StudentTrackerModal
        open={trackerModalOpen}
        onClose={() => setTrackerModalOpen(false)}
      />

      <ToastStack toasts={toasts} />
    </div>
  );
};

export default App;
