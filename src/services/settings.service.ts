import { apiClient } from "@/lib/api-client";
import type { ActiveStatus, ConductSetting, ScoreType, Semester } from "@/types/domain";

export const scoreSettingService = {
  async getAll(params: { limit?: number; offset?: number } = { limit: 50, offset: 0 }) {
    const { data } = await apiClient.post<{
      total?: number;
      scoreTypes?: ScoreType[];
      data?: ScoreType[];
    }>("/setting/score-type/get-all", params);
    const items = data.data ?? data.scoreTypes ?? [];
    return { total: data.total ?? items.length, data: items };
  },

  async create(payload: {
    name: ScoreType["name"];
    displayName: string;
    defaultCoefficient: number;
    semester: Semester;
  }) {
    const { data } = await apiClient.post<{ message: string; data: ScoreType }>(
      "/setting/score-type/create",
      payload
    );
    return data;
  },

  async edit(
    id: string,
    payload: {
      name?: ScoreType["name"];
      displayName?: string;
      defaultCoefficient?: number;
      semester?: Semester;
      status?: ActiveStatus;
    }
  ) {
    const { data } = await apiClient.patch<{ message: string; data: ScoreType }>(
      `/setting/score-type/edit/${id}`,
      payload
    );
    return data;
  },

  async syncForClass(classId: string, subjectId: string) {
    const { data } = await apiClient.post("/setting/score-type/sync", {
      classId,
      subjectId,
    });
    return data;
  },
};

export const conductSettingService = {
  async getAll(params: { limit?: number; offset?: number } = { limit: 50, offset: 0 }) {
    const { data } = await apiClient.post<{ total: number; data: ConductSetting[] }>(
      "/conduct-setting",
      params
    );
    return { total: data.total ?? 0, data: data.data ?? [] };
  },

  async getActive(): Promise<ConductSetting[]> {
    const { data } = await apiClient.get<{ data: ConductSetting[] }>(
      "/conduct-setting/active"
    );
    return data.data ?? [];
  },

  async create(payload: {
    name: ConductSetting["name"];
    displayName: string;
    semester: Semester;
    status?: ActiveStatus;
  }) {
    const { data } = await apiClient.post<{ message: string; data: ConductSetting }>(
      "/conduct-setting/create-conduct",
      payload
    );
    return data;
  },

  async update(id: string, payload: Partial<ConductSetting>) {
    const { data } = await apiClient.patch<{ message: string; data: ConductSetting }>(
      `/conduct-setting/${id}`,
      payload
    );
    return data;
  },

  async remove(id: string) {
    const { data } = await apiClient.delete(`/conduct-setting/${id}`);
    return data;
  },
};
