import { AlertCircle, ClipboardCheck, FileSearch, FileUp, MessageCircle, Send } from "lucide-react";
import { AdminCard, CardHeader, StatusBadge } from "./ui";

const attentionItems = [
  {
    title: "특이사항 인원",
    value: "3명",
    desc: "김옥자 식사량 변화, 박영수 사진 누락, 문정호 복약 확인",
    tone: "warning" as const,
  },
  {
    title: "보호자 문의 필요",
    value: "1건",
    desc: "김영희 보호자 문의에 오늘 중 답변이 필요합니다.",
    tone: "progress" as const,
  },
  {
    title: "AI 초안 검토 필요",
    value: "5건",
    desc: "공통 안부 그룹 12명은 묶어서 검토할 수 있습니다.",
    tone: "ready" as const,
  },
];

const actions = [
  { label: "파일 업로드", icon: FileUp, primary: true, href: "/admin/workflow" },
  { label: "추출 결과 확인", icon: FileSearch, primary: false },
  { label: "AI 초안 검토", icon: ClipboardCheck, primary: false },
  { label: "편집 / 송신", icon: Send, primary: false },
];

export function AttentionActions() {
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_390px]">
      <AdminCard className="p-6 lg:p-7">
        <CardHeader eyebrow="Needs Attention" title="특이사항 / 검토 필요 요약" />
        <div className="mt-5 divide-y divide-[#E7EEF6] overflow-hidden rounded-[24px] border border-[#E1EAF4] bg-[#FBFDFF]">
          {attentionItems.map((item) => (
            <div key={item.title} className="grid gap-4 p-5 md:grid-cols-[180px_1fr_auto] md:items-center">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-[#D58A42] ring-1 ring-[#E1EAF4]">
                  <AlertCircle className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-[14px] text-[#667486]">{item.title}</p>
                  <p className="text-[24px] leading-tight tracking-[-0.04em] text-[#14233A]" style={{ fontWeight: 800 }}>
                    {item.value}
                  </p>
                </div>
              </div>
              <p className="text-[14px] leading-relaxed text-[#5D6B7B]">{item.desc}</p>
              <StatusBadge tone={item.tone}>확인 필요</StatusBadge>
            </div>
          ))}
        </div>
      </AdminCard>

      <AdminCard className="p-6 lg:p-7">
        <CardHeader
          eyebrow="Quick Action"
          title="빠른 실행"
          action={<MessageCircle className="h-5 w-5 text-[#8A98A8]" />}
        />
        <div className="mt-5 grid gap-3">
          {actions.map((action) => (
            <a
              key={action.label}
              href={action.href ?? "/admin/workflow"}
              className={`flex items-center justify-between rounded-2xl px-5 py-4 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F7FD3] ${
                action.primary
                  ? "bg-[#256FC1] text-white shadow-[0_18px_38px_-26px_rgba(37,111,193,0.8)] hover:bg-[#1F62AD]"
                  : "border border-[#DCE6F2] bg-[#FBFDFF] text-[#253B55] hover:border-[#BBD2EA] hover:bg-white"
              }`}
            >
              <span className="flex items-center gap-3">
                <span className={`flex h-10 w-10 items-center justify-center rounded-2xl ${action.primary ? "bg-white/[0.15]" : "bg-[#EEF6FF] text-[#256FC1]"}`}>
                  <action.icon className="h-5 w-5" />
                </span>
                <span className="text-[16px]" style={{ fontWeight: 720 }}>{action.label}</span>
              </span>
              <span className={action.primary ? "text-white/[0.7]" : "text-[#8A98A8]"}>바로가기</span>
            </a>
          ))}
        </div>
      </AdminCard>
    </div>
  );
}
