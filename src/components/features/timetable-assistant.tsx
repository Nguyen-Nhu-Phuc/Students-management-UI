"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, Bot, MessageCircle, Send, X } from "lucide-react";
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
    <div className="space-y-2.5 break-words leading-relaxed">
      <p className="font-semibold text-ps-text">
        {startDate === endDate
          ? formatter.format(dateValue(startDate))
          : formatter.formatRange(dateValue(startDate), dateValue(endDate))}
      </p>
      {reply.code === "no_schedule" && <p className="text-ps-muted">{t("Tài khoản của bạn chưa có thông tin thời khóa biểu.")}</p>}
      {reply.code === "empty" && <p className="text-ps-muted">{t("Không có tiết nào trong khoảng thời gian này.")}</p>}
      {[...lessonDays].map(([date, lessons]) => (
        <div key={date} className="space-y-1.5 rounded-xl border border-ps-border/70 bg-ps-cloud/60 p-2.5">
          {startDate !== endDate && (
            <h3 className="text-xs font-bold text-ps-muted">{formatter.format(dateValue(date))}</h3>
          )}
          <ul className="space-y-1.5">
            {lessons.map(({ period, subject, className, teacher }, index) => (
              <li key={index} className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 text-[13px] leading-snug break-words">
                <span className="inline-flex shrink-0 items-center rounded bg-[#1668E3]/10 px-1.5 py-0.5 text-[11px] font-bold text-[#1668E3] dark:text-[#7BB4FF]">
                  {t("Tiết {0}", period)}
                </span>
                <span className="font-semibold text-ps-text">{subject ?? t("Môn học")}</span>
                {className && <span className="text-ps-muted">· {t("Lớp {0}", className)}</span>}
                {teacher && <span className="text-ps-muted">· {teacher}</span>}
              </li>
            ))}
          </ul>
        </div>
      ))}
      <Link
        href={timetableHref}
        onClick={close}
        className="inline-flex items-center gap-1.5 pt-0.5 text-xs font-semibold text-[#1668E3] hover:underline dark:text-[#7BB4FF]"
      >
        {t("Mở thời khóa biểu")} <ArrowRight size={14} aria-hidden="true" />
      </Link>
    </div>
  );
}

export function TimetableAssistant({ role }: { role: "teacher" | "student" }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const latest = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [question, setQuestion] = useState("");
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const pending = exchanges.length > 0 && exchanges.at(-1)?.reply === undefined;

  useEffect(() => {
    if (open) {
      latest.current?.scrollIntoView({ block: "end" });
      inputRef.current?.focus();
    }
  }, [exchanges, open]);

  const close = () => setOpen(false);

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
      {open && (
        <section
          role="dialog"
          aria-labelledby="timetable-assistant-title"
          className="fixed right-4 bottom-20 z-50 flex h-[min(520px,calc(100dvh-7rem))] w-[min(390px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-ps-border bg-ps-surface text-ps-text whitespace-normal shadow-[0_20px_50px_rgba(15,30,54,0.28)] sm:right-6"
        >
          <div className="flex items-center justify-between gap-3 bg-[#1668E3] px-4 py-3.5 text-white">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15">
                <Bot className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 id="timetable-assistant-title" className="truncate text-sm font-bold">
                  {t("Trợ lý học vụ")}
                </h2>
                <p className="truncate text-xs text-white/80">
                  {t("Tra cứu thời khóa biểu của bạn")}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={close}
              aria-label={t("Đóng")}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white/85 transition-colors hover:bg-white/15 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div
            role="log"
            aria-label={t("Cuộc trò chuyện")}
            className="min-h-0 flex-1 space-y-3.5 overflow-x-hidden overflow-y-auto bg-ps-cloud/50 px-4 py-4 text-sm"
          >
            {exchanges.length === 0 && (
              <div className="rounded-2xl rounded-tl-sm border border-ps-border bg-ps-surface px-3.5 py-3 text-ps-muted shadow-2xs">
                <p className="font-medium text-ps-text">
                  {t("Tra cứu thời khóa biểu của bạn")}
                </p>
                <p className="mt-1 text-xs">
                  {role === "teacher"
                    ? t("Ví dụ: Tuần này tôi dạy lớp nào?")
                    : t("Ví dụ: Ngày mai em học môn gì?")}
                </p>
              </div>
            )}
            {exchanges.map(({ request, reply }, index) => (
              <div key={index} className="space-y-2">
                <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-tr-sm bg-[#1668E3] px-3.5 py-2 text-white shadow-2xs leading-relaxed break-words wrap-anywhere">
                  {"question" in request ? request.question : t(SHORTCUTS[request.range])}
                </p>
                <div className="w-fit max-w-[92%] min-w-0 rounded-2xl rounded-tl-sm border border-ps-border bg-ps-surface px-3.5 py-2.5 shadow-2xs leading-relaxed break-words wrap-anywhere">
                  {reply ? (
                    <ScheduleReply reply={reply} timetableHref={`/${role}/timetable`} close={close} />
                  ) : (
                    <span className="text-ps-muted">{t("Đang tra cứu…")}</span>
                  )}
                  {index === exchanges.length - 1 &&
                    (reply?.code === "assistant_unavailable" || reply?.code === "request_failed") && (
                      <Button className="mt-2" variant="outline" size="xs" onClick={() => void submit(request, true)}>
                        {t("Thử lại")}
                      </Button>
                    )}
                </div>
              </div>
            ))}
            <div ref={latest} />
          </div>

          <div className="space-y-2.5 border-t border-ps-border bg-ps-surface px-3.5 py-3">
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(SHORTCUTS) as TimetableRange[]).map((range) => (
                <button
                  key={range}
                  type="button"
                  disabled={pending}
                  onClick={() => void submit({ range })}
                  className="rounded-full border border-ps-border bg-ps-cloud px-3 py-1 text-xs font-semibold text-ps-text transition-colors hover:border-[#1668E3] hover:text-[#1668E3] disabled:opacity-50 cursor-pointer"
                >
                  {t(SHORTCUTS[range])}
                </button>
              ))}
            </div>
            <form onSubmit={sendQuestion} className="flex items-center gap-2">
              <Input
                ref={inputRef}
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                maxLength={300}
                aria-label={t("Hỏi về thời khóa biểu")}
                placeholder={t("Hỏi về thời khóa biểu")}
                className="min-w-0"
              />
              <Button
                type="submit"
                className="shrink-0 bg-[#1668E3] hover:bg-[#1053BA]"
                disabled={pending || !question.trim()}
                aria-label={t("Gửi câu hỏi")}
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </Button>
            </form>
          </div>
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={t("Trợ lý học vụ")}
        aria-expanded={open}
        className="fixed right-4 bottom-5 z-50 inline-flex items-center gap-2 rounded-full bg-[#1668E3] px-4 py-3 text-sm font-semibold text-white shadow-[0_10px_28px_rgba(22,104,227,0.42)] transition-all hover:bg-[#1053BA] active:scale-[0.98] cursor-pointer sm:right-6"
      >
        {open ? (
          <X className="h-4 w-4 shrink-0" aria-hidden="true" />
        ) : (
          <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
        )}
        <span className="whitespace-nowrap">{t("Trợ lý học vụ")}</span>
      </button>
    </>
  );
}
