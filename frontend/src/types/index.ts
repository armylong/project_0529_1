export enum RoleType {
  ADMIN = 'admin',
  FINANCE = 'finance',
  BUSINESS_USER = 'business_user',
  VIEWER = 'viewer',
}

export enum TransactionType {
  OCCUPY = 'occupy',
  CANCEL = 'cancel',
  ADJUST = 'adjust',
}

export enum WarningStatus {
  PENDING = 'pending',
  ACKNOWLEDGED = 'acknowledged',
  RESOLVED = 'resolved',
}

export interface User {
  id: number;
  username: string;
  role: RoleType;
  full_name: string | null;
  is_active: boolean;
}

export interface Department {
  id: number;
  name: string;
  code: string;
  description: string | null;
  is_active: boolean;
}

export interface BudgetSubject {
  id: number;
  name: string;
  code: string;
  description: string | null;
  is_active: boolean;
}

export interface BudgetLimit {
  id: number;
  department_id: number;
  subject_id: number;
  total_amount: number;
  used_amount: number;
  effective_date: string;
  expiry_date: string | null;
  is_active: boolean;
}

export interface BudgetBalance {
  budget_limit_id: number;
  department_id: number;
  department_name: string;
  subject_id: number;
  subject_name: string;
  total_amount: number;
  used_amount: number;
  available_amount: number;
  usage_percentage: number;
  available_percentage: number;
  is_active: boolean;
}

export interface BudgetTransaction {
  id: number;
  department_id: number;
  department_name: string | null;
  subject_id: number;
  subject_name: string | null;
  amount: number;
  transaction_type: TransactionType;
  reference_no: string | null;
  description: string | null;
  created_by: number | null;
  creator_name: string | null;
  parent_id: number | null;
  created_at: string;
}

export interface WarningEvent {
  id: number;
  department_id: number;
  department_name: string | null;
  subject_id: number;
  subject_name: string | null;
  budget_limit_id: number | null;
  current_used: number | null;
  total_budget: number | null;
  usage_percentage: number | null;
  threshold_percentage: number;
  status: WarningStatus;
  acknowledged_by: number | null;
  acknowledged_at: string | null;
  resolved_at: string | null;
  created_at: string;
}

export interface WarningScanResult {
  scanned_count: number;
  generated_count: number;
  skipped_count: number;
  message: string;
}

export interface Token {
  access_token: string;
  token_type: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface OccupyRequest {
  department_id: number;
  subject_id: number;
  amount: number;
  description?: string;
  reference_no?: string;
}

export interface BudgetLimitCreate {
  department_id: number;
  subject_id: number;
  total_amount: number;
  effective_date: string;
  expiry_date?: string | null;
}
