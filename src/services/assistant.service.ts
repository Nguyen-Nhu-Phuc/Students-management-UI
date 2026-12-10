import { isAxiosError } from "axios";
import { apiClient } from "@/lib/api-client";

export type TimetableRange = "today" | "tomorrow" | "week";
export type TimetableRequest = { question: string } | { range: TimetableRange };

interface Lesson {
  date: string;
  period: number;
  subject: string | null;
  className: string | null;
  teacher: string | null;
}

export type TimetableReply =
  | {
      code: "ok" | "empty" | "no_schedule";
      range: { startDate: string; endDate: string };
      lessons: Lesson[];
    }
  | { code: "unsupported" | "assistant_unavailable" | "request_failed" };

export async function askTimetable(request: TimetableRequest): Promise<TimetableReply> {
  try {
    const { data } = await apiClient.post<TimetableReply>("/assistant/timetable", request);
    return data;
  } catch (error) {
    if (isAxiosError(error) && error.response?.data?.code === "assistant_unavailable") {
      return { code: "assistant_unavailable" };
    }
    return { code: "request_failed" };
  }
}
