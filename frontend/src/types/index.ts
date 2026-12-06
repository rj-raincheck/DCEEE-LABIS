export type ProgramPrefix = "ALL" | "EE" | "CPE" | "ECE";
export type EquipmentStatus = "Available" | "Fully Borrowed" | "Out of Stock";
export type EquipmentStatusFilter = "ALL" | EquipmentStatus;
export type AuditAction = "APPROVED" | "DENIED" | "RETURNED";
export type AuditActionFilter = "ALL" | AuditAction;
export type ViewMode = "student" | "admin";
export type AdminTab = "queue" | "checkouts" | "inventory" | "logs";
export type ToastType = "success" | "error" | "info";

export interface ProgramOption {
  prefix: "EE" | "CPE" | "ECE";
  label: string;
}

export interface EquipmentItem {
  item_code: string;
  name: string;
  program: "EE" | "CPE" | "ECE" | string;
  specifications: string;
  available_quantity: number;
  borrowed_quantity: number;
  damaged_quantity: number;
  free_quantity: number;
  status: EquipmentStatus;
}

export interface RequestedItemEntry {
  item_id: string;
  item_name: string;
  quantity: number;
}

export interface BorrowRequestRecord {
  request_id: string;
  borrower_id: string;
  borrower_name: string;
  date_borrowed: string;
  intended_borrow_date: string;
  intended_borrow_time: string;
  requested_items: RequestedItemEntry[];
  in_queue: boolean;
  queue_seq: number;
  queue_position?: number;
  date_returned: string | null;
  damaged_items: Record<string, number>;
}

export interface AuditLogEntry {
  log_id: string;
  seq: number;
  action: AuditAction;
  request_id: string;
  borrower_id: string;
  borrower_name: string;
  date_borrowed: string;
  date_logged: string;
  date_returned: string | null;
  items: RequestedItemEntry[];
  damaged_items: Record<string, number>;
  notes: string;
}

export interface DashboardStats {
  total_equipment_types: number;
  total_units: number;
  available_units: number;
  borrowed_units: number;
  damaged_units: number;
  pending_queue_count: number;
  active_checkouts_count: number;
  borrow_logs_count: number;
  front_of_queue_id: string | null;
}

export interface SystemStatusResponse {
  ok: true;
  database_mode: "firebase_firestore" | "local_fallback" | "memory";
  database_message: string;
  programs: ProgramOption[];
  stats: DashboardStats;
}

export interface InventoryListResponse {
  ok: true;
  items: EquipmentItem[];
  count: number;
  exact_o1_match: boolean;
}

export interface StudentTrackingResponse {
  ok: true;
  student_id: string;
  pending_queue: BorrowRequestRecord[];
  active_checkouts: BorrowRequestRecord[];
  history: AuditLogEntry[];
}

export interface CartItem {
  item_id: string;
  name: string;
  quantity: number;
  max_free: number;
}

export interface ToastMessage {
  id: number;
  message: string;
  type: ToastType;
}
