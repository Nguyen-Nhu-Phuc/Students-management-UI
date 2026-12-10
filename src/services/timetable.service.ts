import { apiClient } from "@/lib/api-client";
import type { TeacherAvailabilityResponse, Timetable } from "@/types/domain";

export const timetableService = {
  async generate(payload: { classId: string; includeAfternoon?: boolean }) {
    const { data } = await apiClient.post<{
      message: string;
      data: { message?: string; totalPeriods?: number; data?: Timetable["timetable"] };
    }>("/timetable/generate", payload);
    return data;
  },

  async getAll(params?: { classId?: string; gradeId?: string; teacherId?: string }) {
    const { data } = await apiClient.get<{ total: number; data: Timetable[] }>(
      "/timetable",
      { params }
    );
    return { total: data.total ?? 0, data: data.data ?? [] };
  },

  async getByClass(classId: string): Promise<Timetable | null> {
    const { data } = await apiClient.get<{ data: Timetable | null }>(
      `/timetable/${classId}`
    );
    return data.data ?? null;
  },

  async updateLesson(
    timetableId: string,
    lessonId: string,
    payload: {
      dayOfWeek: string;
      lesson: number;
      subjectId: string;
      teacherId: string;
    }
  ) {
    const { data } = await apiClient.patch(
      `/timetable/${timetableId}/lesson/${lessonId}`,
      payload
    );
    return data;
  },

  async deleteSlot(timetableId: string, params: { dayOfWeek: string; lesson: number }) {
    const { data } = await apiClient.delete(`/timetable/${timetableId}`, {
      params,
    });
    return data;
  },

  async checkTeacherAvailability(teacherId: string): Promise<TeacherAvailabilityResponse> {
    const { data } = await apiClient.get<{ data: TeacherAvailabilityResponse }>(
      `/timetable/check-conflict/${teacherId}`
    );
    return data.data;
  },
};
