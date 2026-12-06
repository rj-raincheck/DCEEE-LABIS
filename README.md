<img width="2560" height="640" alt="LABIS" src="https://github.com/user-attachments/assets/f074e931-fd78-4cd0-a57e-d77f880ae497" />

# DCEEE LABIS<br>Laboratory Inventory System

Full-stack web application (**React + TypeScript `.tsx`**, **Python Flask**) for **Cavite State University (CvSU) — College of Engineering and Information Technology (CEIT), Department of Computer, Electronics, and Electrical Engineering (DCEEE)**.

---

## Tech Stack

- **Frontend:** React 18, TypeScript (`.tsx`), Vite, modular CSS
- **Backend:** Python 3, Flask REST API, custom CPEN60 ADTs (Hash Table, FIFO Queue `deque`, Arrays)
- **Database:** SQLite (Python standard library)

---

## Features

### Student / General User Interface (Single Page — No Login Required)
- Opens directly into the 2-column workspace showing the **Laboratory Equipment Catalog** alongside the **Digital Borrowing Request Form**.
- **Hash Table Search & Quick Add:** Typing an exact item code highlights an exact match; students can also quick-add directly by code.
- **Live Queue & Student ID Tracker:** Modals to inspect the live FIFO borrowing queue and track pending requests, active checkouts, and transaction history by Student ID.

### Administrator Portal (Password-Protected)
- Accessible via the **Admin Login** button on the student page (prompts for the administrator password before unlocking and switching views).
- **Dashboard KPIs & Live ADT Inspector:** Real-time visibility into Hash Table count, Queue front pointer, Active Checkouts array, and permanent Audit Logs.
- **Strict FIFO Queue Processing:** Approve (dequeue to Active Checkouts) or Deny (dequeue and release reserved stock) exclusively from Position #1.
- **Return & Damage Inspection:** Process returns and log damaged units per item, automatically restoring available stock and status.
- **Full Catalog CRUD & CSV Export:** Add equipment with auto-incrementing codes, edit stock/specs/damaged units, delete unused records, and export audit logs to CSV.

---

## Repository Structure
```text
dceee-lab-inventory-system/
├── run.py                                  # Flask backend launcher
├── requirements.txt                        # Python dependencies
├── .env.example                            # Admin password
├── backend/
│   ├── app.py                              # Flask REST API + serves frontend/dist in production
│   ├── config.py                           # Environment configuration
│   ├── core/
│   │   ├── inventory_seed.py               # All 88 official DCEEE items (EE, CPE, ECE)
│   │   └── lab_system.py                   # Hash Table, FIFO Queue (deque), Arrays
│   └── services/
│       └── local_storage.py                # SQLite persistence and JSON migration
├── backend/data/ (the data folder inside backend/)
│   └── local_db.sqlite3                    # Created automatically on first run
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
As of December 2, 2026, the DCEEE LABIS project is deployed via Railway:
https://dceee-labis.up.railway.app/<br>
https://dceee-labis.up.railway.app/<br>
https://dceee-labis.up.railway.app/

If you want to test out the program locally via source code, follow these steps.

### 1. Backend Setup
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

### 2. Configure Environment Variables

The Flask backend loads environment variables from a `.env` file located in the project root (`DCEEE-LABIS/.env`). If no `.env` file is present, the app falls back to default values (such as `ADMIN_PASSWORD=dceee2026`).

#### Step 1: Create `.env`

* **If `.env.example` exists in the project root**, copy it to `.env`:
  * **Windows (PowerShell):**
    ```powershell
    Copy-Item .env.example .env
    ```
  * **macOS / Linux / Git Bash:**
    ```bash
    cp .env.example .env
    ```

* **If `.env.example` does not exist yet**, create a new file named `.env` in the root `DCEEE-LABIS/` folder (make sure it is named `.env`, not `.env.txt`):
  * **Windows (PowerShell):**
    ```powershell
    @"
    SECRET_KEY=dceee-cpen60-dev-secret
    ADMIN_PASSWORD=your_new_password
    "@ | Out-File -FilePath .env -Encoding utf8
    ```
  * **macOS / Linux / Git Bash:**
    ```bash
    cat << 'EOF' > .env
    SECRET_KEY=dceee-cpen60-dev-secret
    ADMIN_PASSWORD=your_new_password
    EOF
    ```

#### Step 2: Set Your Admin Password and Secret Key

Open `.env` in your text editor and update the values before starting the server:

```env
SECRET_KEY=dceee-cpen60-dev-secret
ADMIN_PASSWORD=your_new_password
```

### 3. Frontend Setup (React + TypeScript `.tsx`)
```bash
cd frontend
npm install
```

### 4. Run in Development Mode (2 Terminals)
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

### 5. Production Build (Single Server via Flask)
```bash
cd frontend
npm run build
cd ..
python run.py
```
Open **http://127.0.0.1:5000** — Flask serves the compiled React production bundle from `frontend/dist/`.

### 6. Run Automated Backend Tests (TC-01 to TC-15)
```bash
python -m unittest discover -s tests -v
```

The program stores data in `backend/data/local_db.sqlite3`. On first startup, any existing `backend/data/local_db.json` data is imported automatically; the JSON file is kept as a backup. To reset the database, stop the Python backend and delete `local_db.sqlite3`. A fresh database is created when the backend starts again.
