export type UserRole = "admin" | "teacher" | "student" | "parent";

export interface AuthUser {
  id: string;
  _id?: string;
  username: string;
  role: UserRole;
  linkedId?: string | Record<string, unknown> | null;
  roleRef?: "Student" | "Teacher" | "Parent" | null;
  lastLogin?: string;
}

export interface LoginResponse {
  message: string;
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
}

export interface RegisterPayload {
  username: string;
  password: string;
  role: "admin" | "teacher" | "student";
  profileData?: Record<string, unknown>;
}

export interface ChangePasswordPayload {
  oldPassword: string;
  newPassword: string;
}

export interface ResetPasswordPayload {
  userId: string;
  newPassword: string;
}
