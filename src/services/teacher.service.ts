import { apiClient } from "@/lib/api-client";
import type { Teacher } from "@/types/domain";

export const teacherService = {
  async getAll(params: { limit?: number; offset?: number } = { limit: 15, offset: 0 }) {
    const { data } = await apiClient.post<{
      total: number;
      data: Teacher[];
    }>("/teacher", params);
    return { total: data.total ?? 0, data: data.data ?? [] };
  },

  async count(): Promise<number> {
    const { data } = await apiClient.get<{ total: number }>("/teacher/count");
    return data.total ?? 0;
  },

  async getOne(id: string): Promise<Teacher> {
    const { data } = await apiClient.get<{ data: Teacher }>(`/teacher/${id}`);
    return data.data;
  },

  /**
   * BE endpoint `GET /v1/api/teacher/teacher/get-one` returns a User document
   * with the populated Teacher profile inside `data.linkedId`.
   */
  async getMe(): Promise<Teacher> {
    const { data } = await apiClient.get<{
      data: Teacher | { _id: string; username: string; role: string; linkedId?: Teacher | null };
    }>("/teacher/teacher/get-one");
    const raw = data.data;
    if (raw && "linkedId" in raw && raw.linkedId && typeof raw.linkedId === "object") {
      return raw.linkedId;
    }
    return raw as Teacher;
  },

  async edit(id: string, payload: Partial<Teacher>) {
    const { data } = await apiClient.patch<{ message: string; data: Teacher }>(
      `/teacher/${id}`,
      payload
    );
    return data;
  },

  async assignSubjects(teacherId: string, subjectIds: string[]) {
    const { data } = await apiClient.patch(`/teacher/assign-department/${teacherId}`, {
      subjectIds,
    });
    return data;
  },

  async assignTeachingToClass(
    teacherId: string,
    payload: { classId: string; subjectIds: string[] }
  ) {
    const { data } = await apiClient.patch(
      `/teacher/assign-teacher/${teacherId}`,
      payload
    );
    return data;
  },

  /**
   * Note: BE `unassignTeachingFromClassService` compares `String(subjectIds)` against
   * a single subject ID string (not an array). Passing a single subjectId string matches BE 100%.
   */
  async unassignTeaching(payload: {
    teacherId: string;
    classId: string;
    subjectIds: string;
  }) {
    const { data } = await apiClient.post("/teacher/unassign-teaching", payload);
    return data;
  },

  async getNotInCharge(): Promise<Teacher[]> {
    const { data } = await apiClient.get<{ data: Teacher[] }>(
      "/teacher/not-in-charge/list"
    );
    return data.data ?? [];
  },

  async getSelectList(): Promise<Teacher[]> {
    const { data } = await apiClient.get<{ data: Teacher[] }>("/teacher/select/list");
    return data.data ?? [];
  },

  async getNotInDepartment(): Promise<Teacher[]> {
    const { data } = await apiClient.get<{ data: Teacher[] }>(
      "/teacher/select/list/not-in-department"
    );
    return data.data ?? [];
  },
};
