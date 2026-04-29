import { useMemo, useState } from "react";
import { ArrowRight, Check, MessageSquareText, Paperclip } from "lucide-react";
import { DashboardHeader } from "../components/admin-dashboard/dashboard-header";
import { categoryDotColor, initialNotices, type NoticeCategory } from "../lib/notices";
import {
  getReadNoticeIds,
  markAllNoticesRead,
} from "../lib/notice-state";

type CategoryFilter = "전체" | NoticeCategory;

const filterOptions: CategoryFilter[] = ["전체", "공지", "기능", "정책", "팁"];

export function AdminNoticesPage() {
  const [readIds, setReadIds] = useState<Set<string>>(() => getReadNoticeIds());
  const [filter, setFilter] = useState<CategoryFilter>("전체");

  const filteredNotices = useMemo(
    () => (filter === "전체" ? initialNotices : initialNotices.filter((notice) => notice.category === filter)),
    [filter],
  );

  const unreadCount = initialNotices.filter((notice) => !readIds.has(notice.id)).length;

  function handleMarkAllRead() {
    const next = markAllNoticesRead(initialNotices.map((notice) => notice.id));
    setReadIds(next);
  }

  return (
    <div className="min-h-screen bg-[#F6F6F2] text-[#172033]">
      <DashboardHeader />

      <main className="admin-dashboard-enter">
        <div className="mx-auto max-w-[1320px] px-5 py-7 sm:px-8 lg:py-9">
          <section className="border border-[#D8DEE8] bg-white px-5 py-4 shadow-[0_14px_34px_-32px_rgba(20,35,58,0.45)]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[12px] uppercase text-[#6E7786]">Notices</p>
                <h1 className="mt-1 text-[28px] text-[#172033]" style={{ fontWeight: 780 }}>
                  공지사항
                </h1>
                <p className="mt-1 text-[13px] text-[#677180]">
                  서비스 업데이트, 점검, 정책 변경 등 한결 운영팀의 안내가 모입니다.
                </p>
              </div>
              {unreadCount > 0 ? (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="inline-flex h-9 items-center gap-1.5 border border-[#D8DEE8] bg-white px-3 text-[12.5px] text-[#4E5866] transition hover:border-[#AEB8C8] hover:bg-[#F3F6FB]"
                  style={{ fontWeight: 700 }}
                >
                  <Check className="h-4 w-4" />
                  모두 읽음으로 표시
                </button>
              ) : null}
            </div>
          </section>

          <div className="mt-5 flex flex-wrap gap-2">
            {filterOptions.map((option) => {
              const active = filter === option;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => setFilter(option)}
                  className={`h-9 border px-3 text-[12.5px] transition ${
                    active
                      ? "border-[#263247] bg-[#263247] text-white"
                      : "border-[#D8DEE8] bg-white text-[#4E5866] hover:border-[#AEB8C8] hover:bg-[#F3F6FB]"
                  }`}
                  style={{ fontWeight: 720 }}
                >
                  {option}
                </button>
              );
            })}
          </div>

          <section className="mt-4 border border-[#D8DEE8] bg-white shadow-[0_14px_34px_-32px_rgba(20,35,58,0.45)]">
            {filteredNotices.length === 0 ? (
              <div className="flex min-h-[220px] items-center justify-center text-[13px] text-[#9AA3AE]">
                해당 분류의 공지사항이 없습니다.
              </div>
            ) : (
              <ul>
                {filteredNotices.map((notice) => {
                  const unread = !readIds.has(notice.id);
                  return (
                    <li
                      key={notice.id}
                      id={`notice-${notice.id}`}
                      className={`relative border-b border-[#EEF1F5] last:border-b-0 ${unread ? "bg-[#FAFCFF]" : "bg-white"}`}
                    >
                      {unread ? (
                        <span aria-hidden className="absolute inset-y-0 left-0 w-[3px] bg-[#6B8FC1]" />
                      ) : null}
                      <article className="px-5 py-4 sm:px-6 sm:py-5">
                        <header className="flex flex-wrap items-center gap-2 text-[12px] text-[#7A8898]">
                          <span className="inline-flex items-center gap-1.5">
                            <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${categoryDotColor[notice.category]}`} />
                            {notice.category}
                          </span>
                          <span aria-hidden className="text-[#C8CFD8]">·</span>
                          <span className="tabular-nums">{notice.date}</span>
                          {notice.hasAttachment ? (
                            <>
                              <span aria-hidden className="text-[#C8CFD8]">·</span>
                              <span className="inline-flex items-center gap-1">
                                <Paperclip className="h-3 w-3" />
                                첨부 있음
                              </span>
                            </>
                          ) : null}
                          {unread ? (
                            <span
                              className="ml-auto inline-flex items-center bg-[#FFEDED] px-1.5 py-0.5 text-[10.5px] text-[#C24747]"
                              style={{ fontWeight: 720 }}
                            >
                              NEW
                            </span>
                          ) : null}
                        </header>
                        <h2
                          className={`mt-2 text-[16px] leading-snug ${unread ? "text-[#14233A]" : "text-[#3F4855]"}`}
                          style={{ fontWeight: unread ? 780 : 600 }}
                        >
                          {notice.title}
                        </h2>
                        <p className="mt-2 text-[13.5px] leading-relaxed text-[#4E6074]">
                          {notice.body}
                        </p>
                      </article>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <a
            href="/admin/inquiry"
            className="mt-5 flex items-start justify-between gap-4 border border-[#D8DEE8] bg-white px-5 py-4 transition hover:border-[#AEB8C8] hover:bg-[#F8FAFD] shadow-[0_14px_34px_-32px_rgba(20,35,58,0.45)]"
          >
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-[#EEF6FF] text-[#256FC1]">
                <MessageSquareText className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[14px] text-[#172033]" style={{ fontWeight: 760 }}>
                  찾는 답변이 없으신가요?
                </p>
                <p className="mt-0.5 text-[12.5px] text-[#677180]">
                  운영팀에 직접 문의를 남기실 수 있습니다.
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 self-center text-[13px] text-[#256FC1]" style={{ fontWeight: 700 }}>
              문의하기
              <ArrowRight className="h-4 w-4" />
            </span>
          </a>

        </div>
      </main>

      <footer className="border-t border-[#D8DEE8] bg-white">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-2 px-5 py-6 text-[13px] text-[#687383] sm:px-8 md:flex-row md:items-center md:justify-between">
          <span>© 2026 한결 관리자 포털.</span>
          <span>운영 지원: pyokyungbo@gmail.com</span>
        </div>
      </footer>
    </div>
  );
}
