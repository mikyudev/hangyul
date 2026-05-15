import { useEffect, useMemo, useState } from "react";
import { Check, ChevronDown, ChevronUp, Paperclip } from "lucide-react";
import { AdminFooter } from "../components/admin-dashboard/admin-footer";
import { AdminSidebar } from "../components/admin-dashboard/admin-sidebar";
import { categoryDotColor, initialNotices, type NoticeCategory } from "../lib/notices";
import {
  getReadNoticeIds,
  markAllNoticesRead,
} from "../lib/notice-state";

type CategoryFilter = "전체" | NoticeCategory;

const filterOptions: CategoryFilter[] = ["전체", "공지", "기능", "정책", "팁"];
const noticeSignature = "한결 운영팀";

function NoticeBody({ body }: { body: string }) {
  const signatureIndex = body.lastIndexOf(noticeSignature);

  if (signatureIndex < 0) {
    return <p className="mt-3 whitespace-pre-line text-[13.5px] leading-relaxed text-[#4E6074]">{body}</p>;
  }

  return (
    <p className="mt-3 whitespace-pre-line text-[13.5px] leading-relaxed text-[#4E6074]">
      {body.slice(0, signatureIndex)}
      <strong className="text-[#172033]" style={{ fontWeight: 820 }}>
        {noticeSignature}
      </strong>
      {body.slice(signatureIndex + noticeSignature.length)}
    </p>
  );
}

export function AdminNoticesPage() {
  const [readIds, setReadIds] = useState<Set<string>>(() => getReadNoticeIds());
  const [filter, setFilter] = useState<CategoryFilter>("전체");
  const [openNoticeIds, setOpenNoticeIds] = useState<Set<string>>(() => new Set());

  const filteredNotices = useMemo(
    () => (filter === "전체" ? initialNotices : initialNotices.filter((notice) => notice.category === filter)),
    [filter],
  );

  const unreadCount = initialNotices.filter((notice) => !readIds.has(notice.id)).length;

  useEffect(() => {
    const hash = window.location.hash.replace(/^#notice-/, "");
    if (!hash) {
      return;
    }
    const noticeId = decodeURIComponent(hash);
    if (initialNotices.some((notice) => notice.id === noticeId)) {
      setOpenNoticeIds(new Set([noticeId]));
    }
  }, []);

  function handleMarkAllRead() {
    const next = markAllNoticesRead(initialNotices.map((notice) => notice.id));
    setReadIds(next);
  }

  function toggleNotice(noticeId: string) {
    setOpenNoticeIds((current) => {
      const next = new Set(current);
      if (next.has(noticeId)) {
        next.delete(noticeId);
      } else {
        next.add(noticeId);
      }
      return next;
    });
  }

  return (
    <div className="bg-white text-[#172033]">
      <div className="flex min-h-[var(--app-vh)] items-start">
        <AdminSidebar />
        <main className="admin-dashboard-enter flex-1 min-w-0">
        <div className="mx-auto max-w-[1320px] px-5 py-7 sm:px-8 lg:py-9">
          <section className="border border-[#D8DEE8] bg-white px-5 py-4 shadow-[0_14px_34px_-32px_rgba(20,35,58,0.45)]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="text-[28px] text-[#172033]" style={{ fontWeight: 780 }}>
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
                  const attachment = notice.attachment;
                  const expanded = openNoticeIds.has(notice.id);
                  return (
                    <li
                      key={notice.id}
                      id={`notice-${notice.id}`}
                      className={`relative border-b border-[#EEF1F5] last:border-b-0 ${unread ? "bg-[#FAFCFF]" : "bg-white"}`}
                    >
                      {unread ? (
                        <span aria-hidden className="absolute inset-y-0 left-0 w-[3px] bg-[#6B8FC1]" />
                      ) : null}
                      <article
                        className="cursor-pointer px-5 py-4 transition hover:bg-[#F8FAFD] sm:px-6 sm:py-5"
                        role="button"
                        tabIndex={0}
                        aria-expanded={expanded}
                        aria-controls={`notice-body-${notice.id}`}
                        onClick={() => toggleNotice(notice.id)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            toggleNotice(notice.id);
                          }
                        }}
                      >
                        <header className="flex flex-wrap items-center gap-2 text-[12px] text-[#7A8898]">
                          <span className="inline-flex items-center gap-1.5">
                            <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${categoryDotColor[notice.category]}`} />
                            {notice.category}
                          </span>
                          <span aria-hidden className="text-[#C8CFD8]">·</span>
                          <span className="tabular-nums">{notice.date}</span>
                          {notice.author ? (
                            <>
                              <span aria-hidden className="text-[#C8CFD8]">·</span>
                              <span>{notice.author}</span>
                            </>
                          ) : null}
                          {notice.important ? (
                            <span className="inline-flex bg-[#FFF2D8] px-1.5 py-0.5 text-[10.5px] text-[#8A5A12]" style={{ fontWeight: 720 }}>
                              중요
                            </span>
                          ) : null}
                          {notice.hasAttachment || attachment ? (
                            <>
                              <span aria-hidden className="text-[#C8CFD8]">·</span>
                              <span className="inline-flex items-center gap-1">
                                <Paperclip className="h-3 w-3" />
                                {attachment?.label ?? "첨부 있음"}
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
                        <div
                          className={`mt-2 flex w-full items-center justify-between gap-3 text-left text-[16px] leading-snug transition ${
                            unread ? "text-[#14233A]" : "text-[#3F4855]"
                          }`}
                          style={{ fontWeight: unread ? 780 : 600 }}
                        >
                          <span className="min-w-0">{notice.title}</span>
                          {expanded ? (
                            <ChevronUp className="h-4 w-4 shrink-0 text-[#7A8898]" />
                          ) : (
                            <ChevronDown className="h-4 w-4 shrink-0 text-[#7A8898]" />
                          )}
                        </div>
                        {expanded ? (
                          <div id={`notice-body-${notice.id}`}>
                            <NoticeBody body={notice.body} />
                          </div>
                        ) : null}
                        {expanded && attachment ? (
                          <a
                            href={attachment.href}
                            download
                            onClick={(event) => event.stopPropagation()}
                            className="mt-4 inline-flex h-9 items-center gap-1.5 border border-[#CAD3DF] bg-white px-3 text-[12.5px] text-[#263247] transition hover:border-[#8C98AA] hover:bg-[#F3F6FB]"
                            style={{ fontWeight: 720 }}
                          >
                            <Paperclip className="h-3.5 w-3.5" />
                            {attachment.label} 내려받기
                          </a>
                        ) : null}
                      </article>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

        </div>
        </main>
      </div>
      <AdminFooter />
    </div>
  );
}
