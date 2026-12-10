"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, MessageCircle, Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLanguage } from "@/contexts/language-context";
import { askTimetable, type TimetableRange, type TimetableReply, type TimetableRequest } from "@/services/assistant.service";

const SHORTCUTS = {
  today: "Hôm nay",
  tomorrow: "Ngày mai",
  week: "Tuần này",
} satisfies Record<TimetableRange, string>;

interface Exchange {
  request: TimetableRequest;
  reply?: TimetableReply;
}

function ScheduleReply({ reply, timetableHref, close }: {
  reply: TimetableReply;
  timetableHref: string;
  close: () => void;
}) {
  const { locale, t } = useLanguage();

  switch (reply.code) {
    case "unsupported":
      return <p>{t("Bạn có thể hỏi về thời khóa biểu của mình theo ngày hoặc theo tuần.")}</p>;
    case "assistant_unavailable":
      return <p>{t("Trợ lý AI đang bận hoặc chưa sẵn sàng. Bạn vẫn có thể dùng các nút tra cứu nhanh.")}</p>;
    case "request_failed":
      return <p>{t("Không thể tải thời khóa biểu. Vui lòng thử lại.")}</p>;
  }

  const formatter = new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-GB", {
    dateStyle: "full",
    timeZone: "UTC",
  });
  const dateValue = (date: string) => new Date(date + "T00:00:00Z");
  const { startDate, endDate } = reply.range;
  const lessonDays = new Map<string, typeof reply.lessons>();
  for (const lesson of reply.lessons) {
    const day = lessonDays.get(lesson.date);
    if (day) day.push(lesson);
    else lessonDays.set(lesson.date, [lesson]);
  }

  return (
    <div className="space-y-2.5">
      <p className="font-semibold">
        {startDate === endDate
          ? formatter.format(dateValue(startDate))
          : formatter.formatRange(dateValue(startDate), dateValue(endDate))}
      </p>
      {reply.code === "no_schedule" && <p>{t("Tài khoản của bạn chưa có thông tin thời khóa biểu.")}</p>}
      {reply.code === "empty" && <p>{t("Không có tiết nào trong khoảng thời gian này.")}</p>}
      {[...lessonDays].map(([date, lessons]) => (
        <div key={date}>
          {startDate !== endDate && (
            <h3 className="mb-1 text-xs font-bold text-ps-muted">{formatter.format(dateValue(date))}</h3>
          )}
          <ul className="space-y-1.5">
            {lessons.map(({ period, subject, className, teacher }, index) => (
              <li key={index}>
                <strong>{t("Tiết {0}", period)}</strong>
                {" · "}{subject ?? t("Môn học")}
                {className && ` · ${t("Lớp {0}", className)}`}
                {teacher && ` · ${teacher}`}
              </li>
            ))}
          </ul>
        </div>
      ))}
      <Link
        href={timetableHref}
        onClick={close}
        className="inline-flex items-center gap-1.5 font-semibold text-ps-link hover:underline"
      >
        {t("Mở thời khóa biểu")} <ArrowRight size={14} aria-hidden="true" />
      </Link>
    </div>
  );
}

export function TimetableAssistant({ role }: { role: "teacher" | "student" }) {
  const { t } = useLanguage();
  const dialog = useRef<HTMLDialogElement>(null);
  const latest = useRef<HTMLDivElement>(null);
  const [question, setQuestion] = useState("");
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const pending = exchanges.length > 0 && exchanges.at(-1)?.reply === undefined;

  useEffect(() => {
    if (dialog.current?.open) latest.current?.scrollIntoView({ block: "end" });
  }, [exchanges]);

  const close = () => dialog.current?.close();

  async function submit(request: TimetableRequest, retry = false) {
    if (pending) return;
    setExchanges((previous) => [...(retry ? previous.slice(0, -1) : previous), { request }]);
    const reply = await askTimetable(request);
    setExchanges((previous) => [...previous.slice(0, -1), { request, reply }]);
  }

  function sendQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = question.trim();
    if (!text || pending) return;
    setQuestion("");
    void submit({ question: text });
  }

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="w-8.5 shrink-0 p-0"
        title={t("Trợ lý học vụ")}
        aria-label={t("Trợ lý học vụ")}
        aria-haspopup="dialog"
        onClick={() => {
          dialog.current?.showModal();
          latest.current?.scrollIntoView({ block: "end" });
        }}
      >
        <MessageCircle className="h-4 w-4" aria-hidden="true" />
      </Button>

      <dialog
        ref={dialog}
        aria-labelledby="timetable-assistant-title"
        className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-none border-ps-border bg-ps-surface text-ps-text whitespace-normal shadow-2xl backdrop:bg-black/45 sm:max-w-md sm:border-l"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-start justify-between gap-3 border-b border-ps-border px-4 py-4">
            <div>
              <h2 id="timetable-assistant-title" className="text-lg font-bold">{t("Trợ lý học vụ")}</h2>
              <p className="text-sm text-ps-muted">{t("Tra cứu thời khóa biểu của bạn")}</p>
            </div>
            <Button variant="ghost" size="sm" className="shrink-0" aria-label={t("Đóng")} onClick={close}>
              <X className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>

          <div role="log" aria-label={t("Cuộc trò chuyện")} className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 text-sm">
            {exchanges.length === 0 && (
              <p className="text-ps-muted">
                {role === "teacher" ? t("Ví dụ: Tuần này tôi dạy lớp nào?") : t("Ví dụ: Ngày mai em học môn gì?")}
              </p>
            )}
            {exchanges.map(({ request, reply }, index) => (
              <div key={index} className="space-y-2">
                <p className="ml-auto w-fit max-w-[90%] rounded-xl bg-ps-info-tint px-3 py-2 text-ps-text wrap-anywhere">
                  {"question" in request ? request.question : t(SHORTCUTS[request.range])}
                </p>
                <div className="rounded-xl bg-ps-subtle px-3 py-2.5">
                  {reply ? <ScheduleReply reply={reply} timetableHref={`/${role}/timetable`} close={close} /> : t("Đang tra cứu…")}
                  {index === exchanges.length - 1 && (reply?.code === "assistant_unavailable" || reply?.code === "request_failed") && (
                    <Button className="mt-2" variant="outline" size="xs" onClick={() => void submit(request, true)}>
                      {t("Thử lại")}
                    </Button>
                  )}
                </div>
              </div>
            ))}
            <div ref={latest} />
          </div>

          <div className="space-y-3 border-t border-ps-border bg-ps-surface px-4 py-4">
            <div className="flex flex-wrap gap-2">
              {(Object.keys(SHORTCUTS) as TimetableRange[]).map((range) => (
                <Button key={range} variant="secondary" size="xs" disabled={pending} onClick={() => void submit({ range })}>
                  {t(SHORTCUTS[range])}
                </Button>
              ))}
            </div>
            <form onSubmit={sendQuestion} className="flex items-center gap-2">
              <Input
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                maxLength={300}
                aria-label={t("Hỏi về thời khóa biểu")}
                placeholder={t("Hỏi về thời khóa biểu")}
                className="min-w-0"
              />
              <Button type="submit" className="shrink-0" disabled={pending || !question.trim()} aria-label={t("Gửi câu hỏi")}>
                <Send className="h-4 w-4" aria-hidden="true" />
              </Button>
            </form>
          </div>
        </div>
      </dialog>
    </>
  );
}
