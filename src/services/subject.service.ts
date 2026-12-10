import { apiClient } from "@/lib/api-client";
import type { Subject } from "@/types/domain";

export const subjectService = {
  async getAll(params: { limit?: number; offset?: number } = { limit: 50, offset: 0 }) {
    const { data } = await apiClient.post<{ total: number; data: Subject[] }>(
      "/subject",
      params
    );
    return { total: data.total ?? 0, data: data.data ?? [] };
  },

  async count(): Promise<number> {
    const { data } = await apiClient.get<{ total: number }>("/subject/count");
    return data.total ?? 0;
  },

  async getOne(id: string): Promise<Subject> {
    const { data } = await apiClient.get<{ data: Subject }>(`/subject/${id}`);
    return data.data;
  },

  async create(payload: {
    subjectName: string;
    subjectCode: string;
    primarySubject: number;
    description?: string;
    gradeLevels?: number[];
  }) {
    const { data } = await apiClient.post<{ message: string; data: Subject }>(
      "/subject/create",
      { data: payload }
    );
    return data;
  },

  async edit(id: string, payload: Partial<Subject>) {
    const { data } = await apiClient.patch<{ message: string; data: Subject }>(
      `/subject/${id}`,
      { data: payload }
    );
    return data;
  },

  async remove(id: string) {
    const { data } = await apiClient.delete(`/subject/${id}`);
    return data;
  },

  async getNotInDepartment(): Promise<Subject[]> {
    const { data } = await apiClient.get<{ data: Subject[] }>(
      "/subject/not-in-department/list"
    );
    return data.data ?? [];
  },
};
