import { apiClient } from "@/lib/api-client";
import type {
  Student,
  StudentResultItem,
  StudentScoreItem,
  StudentSummaryItem,
  TimetableLesson,
} from "@/types/domain";

export interface StudentListParams {
  limit?: number;
  offset?: number;
  search?: string;
  classId?: string;
  schoolYear?: string;
}

export const studentService = {
  async getAll(params: StudentListParams = { limit: 15, offset: 0 }) {
    const { data } = await apiClient.post<{
      message: string;
      total: number;
      data: Student[];
    }>("/student", params);
    return { total: data.total ?? 0, data: data.data ?? [] };
  },

  async count(): Promise<number> {
    const { data } = await apiClient.get<{ total: number }>("/student/count");
    return data.total ?? 0;
  },

  async getFull(id: string): Promise<Student> {
    const { data } = await apiClient.get<{ data: Student }>(`/student/${id}/full`);
    return data.data;
  },

  async getOne(id: string): Promise<Student> {
    const { data } = await apiClient.get<{ data: Student }>(`/student/${id}`);
    return data.data;
  },

  async edit(id: string, payload: Partial<Student>) {
    const { data } = await apiClient.patch<{ message: string; data: Student }>(
      `/student/edit-student/${id}`,
      payload
    );
    return data;
  },

  async getNotInClass(params: { search?: string; admissionYear?: number } = {}) {
    const { data } = await apiClient.post<{
      total: number;
      data: Student[];
    }>("/student/no-class/all", params);
    return { total: data.total ?? 0, data: data.data ?? [] };
  },

  async moveUpToGrade(payload: { arrayStudent: string[]; newClass: string }) {
    const { data } = await apiClient.post("/student/move-student", payload);
    return data;
  },

  async removeFromClass(studentId: string) {
    const { data } = await apiClient.post("/student/remove-from-class", { studentId });
    return data;
  },

  async downloadExcelTemplate(): Promise<Blob> {
    const { data } = await apiClient.get<Blob>("/student/export/template", {
      responseType: "blob",
    });
    return data;
  },

  async importExcel(file: File) {
    const formData = new FormData();
    formData.append("file", file);
    const { data } = await apiClient.post<{
      message: string;
      imported: number;
      students?: Student[];
      errors?: string[];
    }>("/student/import/excel", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data;
  },

  async inputScore(studentId: string, scoreId: string, score: number | null) {
    const { data } = await apiClient.patch(
      `/student/input-score/${studentId}/${scoreId}`,
      { score }
    );
    return data;
  },

  async inputScoresMultiple(
    scores: { studentId: string; scoreId: string; score: number | null }[]
  ) {
    const { data } = await apiClient.post("/student/input-scores-multiple", {
      scores,
    });
    return data;
  },

  async addScoreColumn(payload: {
    studentId: string;
    subjectId: string;
    scoreTypeId: string;
  }) {
    const { data } = await apiClient.post("/student/add-score-column", payload);
    return data;
  },

  async removeScoreColumn(studentId: string, scoreId: string) {
    const { data } = await apiClient.delete(
      `/student/remove-score-column/${studentId}/${scoreId}`
    );
    return data;
  },

  async addScoreColumnForClass(payload: {
    classId: string;
    subjectId: string;
    scoreTypeId: string;
  }) {
    const { data } = await apiClient.post(
      "/student/add-score-column-for-class",
      payload
    );
    return data;
  },

  async addConduct(studentId: string, conductId: string) {
    const { data } = await apiClient.post(`/student/conduct/${studentId}`, {
      conductId,
    });
    return data;
  },

  async getMyGrades() {
    const { data } = await apiClient.get<{
      data: {
        scores: StudentScoreItem[];
        results: StudentResultItem[];
        summarys: StudentSummaryItem[];
      };
    }>("/student/my-grades");
    return data.data;
  },

  async getMySchedule() {
    const { data } = await apiClient.get<{
      data: { timetable: TimetableLesson[] };
    }>("/student/my-schedule");
    return data.data;
  },

  async getMyClass() {
    const { data } = await apiClient.get<{
      data: {
        student: { fullName: string; studentCode: string };
        className: string;
        schoolYear: string;
        homeroomTeacher?: { _id: string; fullName: string; teacherCode?: string } | null;
      };
    }>("/student/my-class");
    return data.data;
  },
};
