import { Megaphone, Paperclip } from "lucide-react";
import { initialNotices } from "../../lib/notices";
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

function PlaceholderCard() {
  return (
    <AdminCard className="flex min-h-[360px] items-center justify-center p-5 lg:p-6">
      <span className="text-[13px] text-[#9AA3AE]">준비 중인 영역입니다</span>
    </AdminCard>
  );
}

export function AttentionActions() {
  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_390px] xl:items-stretch">
      <NoticeBoardCard />
      <PlaceholderCard />
    </div>
  );
}
