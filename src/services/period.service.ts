import { apiClient } from "@/lib/api-client";
import type { Period } from "@/types/domain";

export const periodService = {
  async getAll(params: { limit?: number; offset?: number } = { limit: 100, offset: 0 }) {
    const { data } = await apiClient.post<{
      total?: number;
      periods?: Period[];
      data?: Period[];
    }>("/period/get-all", params);
    const items = data.data ?? data.periods ?? [];
    return { total: data.total ?? items.length, data: items };
  },

  async getOne(id: string): Promise<Period> {
    const { data } = await apiClient.get<Period>(`/period/get-one/${id}`);
    return data;
  },

  async create(payload: { lessonCount: number; subject: string; grade: string }) {
    const { data } = await apiClient.post<{ message: string; data: Period }>(
      "/period/create",
      { data: payload }
    );
    return data;
  },

  async update(
    id: string,
    payload: { lessonCount?: number; subject?: string; grade?: string }
  ) {
    const { data } = await apiClient.patch<{ message: string; data: Period }>(
      `/period/update/${id}`,
      { data: payload }
    );
    return data;
  },

  async remove(id: string) {
    const { data } = await apiClient.delete(`/period/delete/${id}`);
    return data;
  },
};
