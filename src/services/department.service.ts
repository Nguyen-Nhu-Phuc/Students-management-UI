import { apiClient } from "@/lib/api-client";
import type { Department, Subject, Teacher } from "@/types/domain";

export const departmentService = {
  async getAll(params: { limit?: number; offset?: number } = { limit: 50, offset: 0 }) {
    const { data } = await apiClient.post<{
      total?: number;
      departments?: Department[];
      data?: Department[];
    }>("/department", params);
    const items = data.data ?? data.departments ?? [];
    return { total: data.total ?? items.length, data: items };
  },

  async count(): Promise<number> {
    const { data } = await apiClient.get<{ total: number }>("/department/count");
    return data.total ?? 0;
  },

  async getOne(id: string): Promise<Department> {
    const { data } = await apiClient.get<Department>(`/department/${id}`);
    return data;
  },

  async create(payload: {
    name: string;
    description?: string;
    teachers?: string[];
    subjects?: string[];
  }) {
    const { data } = await apiClient.post<{ message: string; data: Department }>(
      "/department/create",
      payload
    );
    return data;
  },

  async edit(
    id: string,
    payload: {
      name?: string;
      description?: string;
      teachers?: string[];
      subjects?: string[];
    }
  ) {
    const { data } = await apiClient.patch<{ message: string; data: Department }>(
      `/department/${id}`,
      payload
    );
    return data;
  },

  async remove(id: string) {
    const { data } = await apiClient.delete(`/department/${id}`);
    return data;
  },

  async assignHead(departmentId: string, teacherId: string) {
    const { data } = await apiClient.patch(`/department/assign/${departmentId}`, {
      teacherId,
    });
    return data;
  },

  /**
   * BE returns: { message, data: { id, department, data: Teacher[] } }
   */
  async getHeadCandidates(departmentId: string): Promise<{
    id?: string;
    department?: string;
    teachers: Teacher[];
  }> {
    const { data } = await apiClient.get<{
      data?: { id?: string; department?: string; data?: Teacher[]; teachers?: Teacher[] };
    }>(`/department/list-head-of-department/${departmentId}`);
    return {
      id: data.data?.id,
      department: data.data?.department,
      teachers: data.data?.data ?? data.data?.teachers ?? [],
    };
  },

  /**
   * BE returns: { message, data: { id, department, data: Subject[] } }
   */
  async getSubjectsInDepartment(departmentId: string): Promise<{
    id?: string;
    department?: string;
    subjects: Subject[];
  }> {
    const { data } = await apiClient.get<{
      data?: { id?: string; department?: string; data?: Subject[]; subjects?: Subject[] };
    }>(`/department/list-subject/${departmentId}`);
    return {
      id: data.data?.id,
      department: data.data?.department,
      subjects: data.data?.data ?? data.data?.subjects ?? [],
    };
  },
};
