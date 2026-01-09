
export enum UserRole {
  ADMIN = 'ADMIN',
  MANAGER = 'MANAGER',
  STAFF = 'STAFF'
}

export interface UserGroup {
  id: string;
  name: string; // e.g., "Phòng Kinh Doanh 1", "Ban Giám Đốc"
  description?: string;
}

export interface ReportCategory {
  id: string;
  name: string; // e.g., "Tài Chính", "Nhân Sự", "Vận Hành"
  description?: string;
  order: number;
}

export interface User {
  id: string; // This will now match the Firebase Auth UID
  email: string;
  name: string;
  role: UserRole;
  isActive: boolean;
  // password?: string; // REMOVED: Managed by Firebase Auth
  isTwoFactorEnabled?: boolean;
  twoFactorSecret?: string; // Still needed for App-level 2FA logic, but protected by RLS later
  groupIds?: string[];
}

export interface FeedbackData {
  id: string;
  date: string;
  category: string;
  content: string;
  status: 'Pending' | 'Reviewed' | 'Approved';
  submittedBy: string;
}

export interface ReportConfig {
  id: string;
  title: string;
  type: 'SHEET' | 'POWERBI' | 'CUSTOM';
  url: string;
  description: string;
  categoryId: string;
  allowedGroupIds: string[];
  allowedUserIds: string[];
}

export interface ActivityLog {
  id: string;
  action: string;
  target: string;
  userEmail: string;
  timestamp: string;
  metadata?: any;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  is2FAVerified: boolean;
}
