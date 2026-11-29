# DCEEE Laboratory Inventory Tracking and Borrowing System

Full-stack web application (**React + TypeScript `.tsx`**, **Python Flask**, **Firebase Firestore**) for **Cavite State University (CvSU) — College of Engineering and Information Technology (CEIT), Department of Computer, Electronics, and Electrical Engineering (DCEEE)**.

Developed for **CPEN60: Data Structures and Algorithm Analysis** (BSCPE 2-2, Group 4).

---

## Tech Stack

- **Frontend:** React 18, TypeScript (`.tsx`), Vite, modular CSS
- **Backend:** Python 3, Flask REST API, custom CPEN60 ADTs (Hash Table, FIFO Queue `deque`, Arrays)
- **Database:** Firebase Firestore (`firebase-admin` SDK) with automatic local JSON fallback for zero-config testing

---

## Features

### Student / General User Interface (Single Page — No Login Required)
- Opens directly into the 2-column workspace showing the **88-item Laboratory Equipment Catalog** (`BS EE`, `BSCPE`, `BS ECE`) alongside the **Digital Borrowing Request Form**.
- **O(1) Hash Table Search & Quick Add:** Typing an exact item code (e.g., `EE-01`, `CPE-15`) highlights an `O(1)` exact match; students can also quick-add directly by code.
- **Live Queue & Student ID Tracker:** Modals to inspect the live FIFO borrowing queue and track pending requests, active checkouts, and transaction history by Student ID.

### Administrator Portal (Password-Protected)
- Accessible via the **Admin Login** button on the student page (prompts for the administrator password before unlocking and switching views).
- **Dashboard KPIs & Live ADT Inspector:** Real-time visibility into Hash Table count, Queue front pointer, Active Checkouts array, and permanent Audit Logs.
- **Strict FIFO Queue Processing:** Approve (dequeue to Active Checkouts) or Deny (dequeue and release reserved stock) exclusively from Position #1.
- **Return & Damage Inspection:** Process returns and log damaged units per item, automatically restoring available stock and status.
- **Full Catalog CRUD & CSV Export:** Add equipment with auto-incrementing codes (`EE-XX`, `CPE-XX`, `ECE-XX`), edit stock/specs/damaged units, delete unused records, and export audit logs to CSV.

---

## Repository Structure

```text
dceee-lab-inventory-system/
├── run.py                                  # Flask backend launcher
├── requirements.txt                        # Python dependencies
├── .env.example                            # Admin password & Firebase config template
├── firestore.rules                         # Firestore security rules
├── backend/
│   ├── app.py                              # Flask REST API + serves frontend/dist in production
│   ├── config.py                           # Environment configuration
│   ├── core/
│   │   ├── inventory_seed.py               # All 88 official DCEEE items (EE, CPE, ECE)
│   │   └── lab_system.py                   # Hash Table, FIFO Queue (deque), Arrays
│   └── services/
│       └── firebase_service.py             # Firebase Firestore persistence + local fallback
├── frontend/
│   ├── index.html                          # Vite root HTML
│   ├── package.json                        # React 18, TypeScript, Vite
│   ├── tsconfig.json                       # Strict TypeScript configuration
│   ├── vite.config.ts                      # Dev proxy (/api -> http://127.0.0.1:5000)
│   └── src/
│       ├── main.tsx                        # React entry point
│       ├── App.tsx                         # Root layout, view router, modals & toasts
│       ├── types/
│       │   └── index.ts                    # Shared TypeScript interfaces
│       ├── services/
│       │   └── api.ts                      # Strongly-typed REST API client
│       ├── styles/                         # Modular CSS stylesheets
│       └── components/
│           ├── Navbar.tsx
│           ├── Footer.tsx
│           ├── StatusBadges.tsx
│           ├── ToastStack.tsx
│           ├── student/
│           │   ├── StudentPortal.tsx
│           │   ├── InventoryTable.tsx
│           │   ├── BorrowRequestForm.tsx
│           │   ├── LiveQueueModal.tsx
│           │   └── StudentTrackerModal.tsx
│           └── admin/
│               ├── AdminLoginModal.tsx
│               ├── AdminPortal.tsx
│               ├── AdminKpiBar.tsx
│               ├── PendingQueueTab.tsx
│               ├── ActiveCheckoutsTab.tsx
│               ├── InventoryCrudTab.tsx
│               ├── AuditLogsTab.tsx
│               ├── ReturnInspectionModal.tsx
│               └── EquipmentFormModal.tsx
└── tests/
    └── test_lab_system.py                  # Automated tests covering TC-01 to TC-15
```

---

## Setup & Installation

### 1. Backend Setup (Python + Firebase)
```bash
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS / Linux:
source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
```
Default admin password: **`dceee2026`** (editable via `ADMIN_PASSWORD` in `.env`).

**Connect Firebase Firestore:**
1. Open the [Firebase Console](https://console.firebase.google.com/) → **Build → Firestore Database → Create database**.
2. Go to **Project Settings → Service accounts → Generate new private key**.
3. Rename the downloaded file to `serviceAccountKey.json` and place it in the project root (ignored by `.gitignore`).

*(Without `serviceAccountKey.json`, the backend automatically runs in Local JSON Fallback mode so you can test right away.)*

### 2. Frontend Setup (React + TypeScript `.tsx`)
```bash
cd frontend
npm install
```

### 3. Run in Development Mode (2 Terminals)
- **Terminal 1 (Backend API on port 5000):**
  ```bash
  python run.py
  ```
- **Terminal 2 (Vite React+TSX dev server on port 5173):**
  ```bash
  cd frontend
  npm run dev
  ```
Open **http://localhost:5173** (Vite automatically proxies all `/api/*` requests to Flask).

### 4. Production Build (Single Server via Flask)
```bash
cd frontend
npm run build
cd ..
python run.py
```
Open **http://127.0.0.1:5000** — Flask serves the compiled React production bundle from `frontend/dist/`.

### 5. Run Automated Backend Tests (TC-01 to TC-15)
```bash
python -m unittest discover -s tests -v
```
