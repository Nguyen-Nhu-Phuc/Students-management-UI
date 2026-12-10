import { apiClient } from "@/lib/api-client";
import type { Grade } from "@/types/domain";

export const gradeService = {
  async getAll(params: { limit?: number; offset?: number } = { limit: 50, offset: 0 }) {
    const { data } = await apiClient.post<{ total: number; data: Grade[] }>(
      "/grade",
      params
    );
    return { total: data.total ?? 0, data: data.data ?? [] };
  },

  async count(): Promise<number> {
    const { data } = await apiClient.get<{ total: number }>("/grade/count");
    return data.total ?? 0;
  },

  async getOne(id: string): Promise<Grade> {
    const { data } = await apiClient.get<Grade>(`/grade/${id}`);
    return data;
  },

  async create(payload: {
    gradeName: string;
    gradeCode?: string;
    description?: string;
    schoolYear: string;
  }) {
    const { data } = await apiClient.post<{ message: string; data: Grade }>(
      "/grade/create-grade",
      payload
    );
    return data;
  },

  async edit(id: string, payload: Partial<Grade>) {
    const { data } = await apiClient.patch<{ message: string; data: Grade }>(
      `/grade/${id}`,
      payload
    );
    return data;
  },
};
