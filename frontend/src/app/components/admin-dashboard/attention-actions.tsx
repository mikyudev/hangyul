import { Megaphone, MessagesSquare, Paperclip, Plus } from "lucide-react";
import { initialNotices } from "../../lib/notices";
import { initialInquiries, inquiryStatusStyles } from "../../lib/inquiries";
import { AdminCard, CardHeader } from "./ui";

function NoticeBoardCard() {
  return (
    <AdminCard className="flex min-h-[360px] flex-col p-5 lg:p-6">
      <CardHeader
        eyebrow="Announcements"
        title="한결 공지사항"
        action={<Megaphone className="h-5 w-5 text-[#8A98A8]" />}
      />
      <ul className="mt-4 flex flex-1 flex-col divide-y divide-[#E3E7EE]">
        {initialNotices.map((notice) => (
          <li
            key={notice.id}
            className="grid flex-1 grid-cols-[60px_1fr_auto] items-center gap-4 px-1 py-3.5"
          >
            <span className="text-center text-[13px] tabular-nums text-[#9AA3AE]">
              {notice.number}
            </span>
            <p className="flex min-w-0 items-center gap-2 truncate text-[14px] text-[#172033]">
              <span className="text-[#687383]">[{notice.category}]</span>
              <span className="truncate" style={{ fontWeight: 540 }}>
                {notice.title}
              </span>
              {notice.hasAttachment ? (
                <Paperclip className="h-3.5 w-3.5 shrink-0 text-[#9AA3AE]" />
              ) : null}
            </p>
            <span className="shrink-0 text-[13px] tabular-nums text-[#9AA3AE]">
              {notice.date}
            </span>
          </li>
        ))}
      </ul>
    </AdminCard>
  );
}

function InquirySummaryCard() {
  const recentInquiries = [...initialInquiries]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 3);
  const pendingCount = initialInquiries.filter((inquiry) => inquiry.status === "접수됨").length;

  return (
    <AdminCard className="flex min-h-[360px] flex-col p-5 lg:p-6">
      <CardHeader
        eyebrow="Support"
        title="1:1 문의"
        action={<MessagesSquare className="h-5 w-5 text-[#8A98A8]" />}
      />

      {recentInquiries.length === 0 ? (
        <div className="mt-4 flex flex-1 flex-col items-center justify-center gap-2 text-[13px] text-[#9AA3AE]">
          <p>아직 보낸 문의가 없습니다.</p>
          <p className="text-[12px]">필요한 안내를 운영팀에 직접 남겨 보세요.</p>
        </div>
      ) : (
        <ul className="mt-4 flex flex-1 flex-col divide-y divide-[#E3E7EE]">
          {recentInquiries.map((inquiry) => (
            <li key={inquiry.id} className="flex flex-1 flex-col justify-center gap-1.5 px-1 py-3">
              <div className="flex items-center gap-2 text-[11.5px] text-[#7A8898]">
                <span
                  className={`inline-flex items-center px-2 py-0.5 text-[11px] ${inquiryStatusStyles[inquiry.status]}`}
                  style={{ fontWeight: 720 }}
                >
                  {inquiry.status}
                </span>
                <span>{inquiry.category}</span>
                <span aria-hidden className="ml-auto tabular-nums text-[#9AA3AE]">
                  {inquiry.createdAt}
                </span>
              </div>
              <p className="truncate text-[14px] text-[#172033]" style={{ fontWeight: 600 }}>
                {inquiry.title}
              </p>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#E3E7EE] pt-4">
        <a
          href="/admin/inquiry"
          className="text-[12.5px] text-[#5C7CA0] transition hover:text-[#2F4B6F]"
          style={{ fontWeight: 700 }}
        >
          {pendingCount > 0 ? `답변 대기 ${pendingCount}건 보기 →` : "전체 문의 내역 보기 →"}
        </a>
        <a
          href="/admin/inquiry"
          className="inline-flex h-9 items-center gap-1.5 border border-[#263247] bg-[#263247] px-3 text-[12.5px] text-white transition hover:bg-[#1c2b46]"
          style={{ fontWeight: 720 }}
        >
          <Plus className="h-3.5 w-3.5" />
          문의 작성
        </a>
      </div>
    </AdminCard>
  );
}

export function AttentionActions() {
  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_390px] xl:items-stretch">
      <NoticeBoardCard />
      <InquirySummaryCard />
    </div>
  );
}
