import { apiClient } from "@/lib/api-client";
import type {
  AuthUser,
  ChangePasswordPayload,
  LoginResponse,
  RegisterPayload,
  ResetPasswordPayload,
} from "@/types/auth";

export const authService = {
  async login(payload: { username: string; password: string }): Promise<LoginResponse> {
    const { data } = await apiClient.post<LoginResponse>("/users/login", payload);
    return data;
  },

  async register(payload: RegisterPayload): Promise<LoginResponse> {
    const { data } = await apiClient.post<LoginResponse>("/users/register", payload);
    return data;
  },

  async registerAdmin(payload: { username: string; password: string }): Promise<LoginResponse> {
    const { data } = await apiClient.post<LoginResponse>("/users/register-admin", {
      ...payload,
      role: "admin",
    });
    return data;
  },

  async getOneUser(id: string): Promise<AuthUser> {
    const { data } = await apiClient.get<{ user: AuthUser }>(`/users/${id}`);
    return data.user;
  },

  async logout(): Promise<{ message: string }> {
    const { data } = await apiClient.post<{ message: string }>("/users/logout");
    return data;
  },

  async changePassword(payload: ChangePasswordPayload): Promise<{ message: string }> {
    const { data } = await apiClient.post<{ message: string }>("/auth/change-password", payload);
    return data;
  },

  async resetPassword(payload: ResetPasswordPayload): Promise<{ message: string }> {
    const { data } = await apiClient.post<{ message: string }>("/auth/reset-password", payload);
    return data;
  },
};
