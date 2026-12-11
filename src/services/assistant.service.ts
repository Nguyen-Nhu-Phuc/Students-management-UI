import { isAxiosError } from "axios";
import { apiClient } from "@/lib/api-client";

export type TimetableRange = "today" | "tomorrow" | "week";
export type AssistantRequest = { question: string } | { range: TimetableRange };

interface Lesson {
  date: string;
  period: number;
  subject: string | null;
  className: string | null;
  teacher: string | null;
}

export type AssistantReply =
  | {
      code: "ok" | "empty" | "no_schedule";
      range: { startDate: string; endDate: string };
      lessons: Lesson[];
    }
  | { code: "answer"; message: string }
  | { code: "assistant_unavailable" | "request_failed" };

export async function askAssistant(request: AssistantRequest): Promise<AssistantReply> {
  try {
    const { data } = await apiClient.post<AssistantReply>("/assistant/chat", request, { timeout: 60_000 });
    return data;
  } catch (error) {
    if (isAxiosError(error) && error.response?.data?.code === "assistant_unavailable") {
      return { code: "assistant_unavailable" };
    }
    return { code: "request_failed" };
  }
}
