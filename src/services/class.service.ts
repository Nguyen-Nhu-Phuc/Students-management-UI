import { apiClient } from "@/lib/api-client";
import type {
  ClassRoom,
  ClassStudentsConductsResponse,
  ClassSubjectScoresResponse,
  Semester,
} from "@/types/domain";

export const classService = {
  async getAll(params: { limit?: number; offset?: number } = { limit: 20, offset: 0 }) {
    const { data } = await apiClient.post<{
      total: number;
      data: ClassRoom[];
    }>("/class", params);
    return { total: data.total ?? 0, data: data.data ?? [] };
  },

  async getWithHomeroom(params: { limit: number; offset: number }) {
    const { data } = await apiClient.post<{ total: number; data: ClassRoom[] }>(
      "/class/with-homeroom-teacher",
      params
    );
    return { total: data.total ?? 0, data: data.data ?? [] };
  },

  async getWithoutHomeroom(params: { limit: number; offset: number }) {
    const { data } = await apiClient.post<{ total: number; data: ClassRoom[] }>(
      "/class/without-homeroom-teacher",
      params
    );
    return { total: data.total ?? 0, data: data.data ?? [] };
  },

  async count(): Promise<number> {
    const { data } = await apiClient.get<{ total: number }>("/class/count");
    return data.total ?? 0;
  },

  async countStudents(classId: string) {
    const { data } = await apiClient.get<{
      data: { classId: string; className: string; studentCount: number };
    }>(`/class/count-students/${classId}`);
    return data.data;
  },

  async getAllIds(): Promise<{ _id: string; className: string; schoolYear?: string }[]> {
    const { data } = await apiClient.get<{
      data: { _id: string; className: string; schoolYear?: string }[];
    }>("/class/all-ids");
    return data.data ?? [];
  },

  async getOne(id: string): Promise<ClassRoom> {
    const { data } = await apiClient.get<{ data: ClassRoom }>(`/class/${id}`);
    return data.data;
  },

  async getByHomeroom(): Promise<ClassRoom> {
    const { data } = await apiClient.get<{ data: ClassRoom }>("/class/by-homeroom");
    return data.data;
  },

  async create(payload: {
    className: string;
    schoolYear: string;
    grade?: string;
    homeroomTeacher?: string;
  }) {
    const { data } = await apiClient.post<{ message: string; data: ClassRoom }>(
      "/class/create-class",
      payload
    );
    return data;
  },

  async edit(
    id: string,
    payload: {
      className?: string;
      schoolYear?: string;
      grade?: string;
      homeroomTeacher?: string;
      students?: string[];
    }
  ) {
    const { data } = await apiClient.patch<{ message: string; data: ClassRoom }>(
      `/class/${id}`,
      payload
    );
    return data;
  },

  async remove(id: string) {
    const { data } = await apiClient.delete<{ message: string }>(`/class/${id}`);
    return data;
  },

  async assignHomeroom(classId: string, teacherId: string) {
    const { data } = await apiClient.post("/class/assign-homeroom", {
      classId,
      teacherId,
    });
    return data;
  },

  async removeHomeroom(classId: string) {
    const { data } = await apiClient.delete(`/class/remove-homeroom/${classId}`);
    return data;
  },

  async arrangeStudents(students: string[], classId: string) {
    const { data } = await apiClient.post("/class/arrange-students", {
      students,
      classId,
    });
    return data;
  },

  async transferStudent(studentId: string, newClassId: string) {
    const { data } = await apiClient.post("/class/transfer-student", {
      studentId,
      newClassId,
    });
    return data;
  },

  /**
   * BE controller wraps service response: { message, data: { message, total, data: ClassRoom[] } }
   */
  async getNotSubjectAssignment(subjectIds: string[]): Promise<ClassRoom[]> {
    const { data } = await apiClient.post<{
      data: ClassRoom[] | { data?: ClassRoom[] };
    }>("/class/not-subject-assignment", { subjectIds });
    if (Array.isArray(data.data)) return data.data;
    return data.data?.data ?? [];
  },

  async getStudentsWithScoresBySubject(
    classId: string,
    subjectId: string
  ): Promise<ClassSubjectScoresResponse> {
    const { data } = await apiClient.post<{ data: ClassSubjectScoresResponse }>(
      "/class/students-scores",
      { classId, subjectId }
    );
    return data.data;
  },

  async getStudentsWithScoresAndConducts(
    classId: string
  ): Promise<ClassStudentsConductsResponse> {
    const { data } = await apiClient.get<{
      data: ClassStudentsConductsResponse;
    }>(`/class/${classId}/students`);
    return data.data;
  },

  async calculateSemester(payload: { semester: Semester; classId: string }) {
    const { data } = await apiClient.post<{
      success: boolean;
      data?: { message: string; total: number };
      message?: string;
    }>("/class/calculate-semester", payload);
    return data;
  },
};
