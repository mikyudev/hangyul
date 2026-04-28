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
    desc: "공통 안내 그룹 12명은 묶어서 검토할 수 있습니다.",
    tone: "ready" as const,
  },
];

const actions = [
  { label: "파일 업로드", icon: FileUp, primary: true, href: "/admin/workflow" },
  { label: "추출 결과 확인", icon: FileSearch, primary: false, href: "/admin/workflow" },
  { label: "AI 초안 검토", icon: ClipboardCheck, primary: false, href: "/admin/workflow" },
  { label: "편집 / 송신", icon: Send, primary: false, href: "/admin/workflow" },
];

export function AttentionActions() {
  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_390px] xl:items-stretch">
      <AdminCard className="flex min-h-[360px] flex-col p-5 lg:p-6">
        <CardHeader eyebrow="Needs Attention" title="특이사항 / 검토 필요 요약" />
        <div className="mt-5 flex flex-1 flex-col divide-y divide-[#E3E7EE] overflow-hidden border border-[#D8DEE8] bg-[#FAFBFC]">
          {attentionItems.map((item) => (
            <div
              key={item.title}
              className="grid min-h-[96px] flex-1 gap-4 p-4 md:grid-cols-[170px_1fr_auto] md:items-center"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center border border-[#D8DEE8] bg-white text-[#D58A42]">
                  <AlertCircle className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-[13px] text-[#687383]">{item.title}</p>
                  <p className="text-[22px] leading-tight text-[#172033]" style={{ fontWeight: 800 }}>
                    {item.value}
                  </p>
                </div>
              </div>
              <p className="text-[14px] leading-relaxed text-[#596371]">{item.desc}</p>
              <StatusBadge tone={item.tone}>확인 필요</StatusBadge>
            </div>
          ))}
        </div>
      </AdminCard>

      <AdminCard className="flex min-h-[360px] flex-col p-5 lg:p-6">
        <CardHeader
          eyebrow="Quick Action"
          title="빠른 실행"
          action={<MessageCircle className="h-5 w-5 text-[#8A98A8]" />}
        />
        <div className="mt-5 grid flex-1 content-between gap-3">
          {actions.map((action) => (
            <a
              key={action.label}
              href={action.href}
              className={`flex min-h-[64px] items-center justify-between border px-4 py-3.5 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#263247] ${
                action.primary
                  ? "border-[#263247] bg-[#263247] text-white hover:bg-[#172033]"
                  : "border-[#D8DEE8] bg-[#FAFBFC] text-[#303A49] hover:bg-white"
              }`}
            >
              <span className="flex items-center gap-3">
                <span
                  className={`flex h-9 w-9 items-center justify-center ${
                    action.primary ? "bg-white/[0.15]" : "bg-[#EEF1F5] text-[#263247]"
                  }`}
                >
                  <action.icon className="h-5 w-5" />
                </span>
                <span className="text-[16px]" style={{ fontWeight: 720 }}>
                  {action.label}
                </span>
              </span>
              <span className={action.primary ? "text-white/[0.7]" : "text-[#8A98A8]"}>바로가기</span>
            </a>
          ))}
        </div>
      </AdminCard>
    </div>
  );
}
