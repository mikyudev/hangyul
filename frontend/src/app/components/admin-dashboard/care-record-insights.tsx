import type { LucideIcon } from "lucide-react";
import {
  Activity,
  Brain,
  ClipboardCheck,
  FileText,
  HeartPulse,
  MessageCircleHeart,
  NotebookPen,
  ShieldCheck,
  Soup,
  Sparkles,
  Stethoscope,
  UserRound,
} from "lucide-react";
import { AdminCard, CardHeader } from "./ui";

type InsightCard = {
  title: string;
  eyebrow: string;
  icon: LucideIcon;
  tone: string;
  rows: Array<{ label: string; value: string }>;
  summary?: string;
};

const insightCards: InsightCard[] = [
  {
    title: "기본 정보",
    eyebrow: "수급자 프로필",
    icon: UserRound,
    tone: "bg-[#E9F1EC] text-[#3F7251]",
    rows: [
      { label: "수급자명", value: "고길동" },
      { label: "생년월일", value: "1930.01.01" },
      { label: "등급 / 인정번호", value: "1등급 · L1111111111" },
      { label: "침실", value: "소망방" },
    ],
  },
  {
    title: "수급자 상태",
    eyebrow: "신체·질환",
    icon: ShieldCheck,
    tone: "bg-[#EEF1F5] text-[#263247]",
    rows: [
      { label: "신체 상태", value: "미선택" },
      { label: "질환", value: "치매 외 미선택" },
      { label: "기저귀", value: "사용" },
      { label: "욕창", value: "없음" },
    ],
  },
  {
    title: "기록 기간",
    eyebrow: "제공기록지",
    icon: FileText,
    tone: "bg-[#F4F6F8] text-[#596371]",
    rows: [
      { label: "시작", value: "2026.04.01 수" },
      { label: "종료", value: "2026.04.05 일" },
      { label: "기관명", value: "체험시설요양원" },
      { label: "기관기호", value: "12345678901" },
    ],
  },
  {
    title: "신체활동지원",
    eyebrow: "활동 수행",
    icon: Activity,
    tone: "bg-[#EAF3FF] text-[#256FC1]",
    rows: [
      { label: "활동 수행일", value: "04/02" },
      { label: "세면/몸단장", value: "수행" },
      { label: "이동 도움", value: "수행" },
      { label: "그 외 날짜", value: "활동 없음" },
    ],
  },
  {
    title: "식사 변화",
    eyebrow: "섭취 패턴",
    icon: Soup,
    tone: "bg-[#FFF6E8] text-[#B7761F]",
    rows: [
      { label: "04/02", value: "유동식·미음" },
      { label: "04/03", value: "일반식·다진식·죽식" },
      { label: "04/04", value: "유동식 유지" },
      { label: "섭취량", value: "각 1정량" },
    ],
    summary: "식사 형태 변화가 있어 보호자 안내와 내부 검토 후보로 표시할 수 있습니다.",
  },
  {
    title: "인지·의사소통",
    eyebrow: "인지관리",
    icon: Brain,
    tone: "bg-[#F2F0FF] text-[#6657C7]",
    rows: [
      { label: "인지관리", value: "04/02 수행" },
      { label: "의사소통 도움", value: "04/02 수행" },
      { label: "기타 날짜", value: "없음" },
      { label: "작성자", value: "이O자" },
    ],
  },
  {
    title: "건강·간호관리",
    eyebrow: "간호 기록",
    icon: Stethoscope,
    tone: "bg-[#FFF0F0] text-[#C75454]",
    rows: [
      { label: "혈압/체온", value: "기록 없음" },
      { label: "건강관리", value: "없음" },
      { label: "간호관리", value: "없음" },
      { label: "응급서비스", value: "없음" },
    ],
  },
  {
    title: "기능회복훈련",
    eyebrow: "훈련·치료",
    icon: HeartPulse,
    tone: "bg-[#E9F1EC] text-[#3F7251]",
    rows: [
      { label: "신체기능훈련", value: "04/02 수행" },
      { label: "물리치료", value: "04/01 수행" },
      { label: "인지훈련", value: "없음" },
      { label: "특이사항", value: "온열치료 후 호전" },
    ],
  },
  {
    title: "작성자 현황",
    eyebrow: "기록 출처",
    icon: NotebookPen,
    tone: "bg-[#EEF1F5] text-[#263247]",
    rows: [
      { label: "04/02", value: "이O자" },
      { label: "04/03", value: "김어쩔" },
      { label: "04/04", value: "임O수" },
      { label: "건강/간호", value: "박O현" },
    ],
  },
  {
    title: "핵심 요약",
    eyebrow: "서비스 후보",
    icon: ClipboardCheck,
    tone: "bg-[#F4F6F8] text-[#596371]",
    rows: [
      { label: "활동", value: "04/02 중심" },
      { label: "식사", value: "형태 변화 있음" },
      { label: "상태", value: "전반적으로 안정" },
      { label: "특이사항", value: "치료 후 호전" },
    ],
  },
  {
    title: "보호자 메시지",
    eyebrow: "알림톡 초안",
    icon: MessageCircleHeart,
    tone: "bg-[#FFF6E8] text-[#B7761F]",
    rows: [
      { label: "오늘 상태", value: "안정적" },
      { label: "식사", value: "정상 섭취" },
      { label: "활동", value: "일부 도움 필요" },
      { label: "특이사항", value: "없음" },
    ],
  },
  {
    title: "AI·관리자 검토",
    eyebrow: "검토 큐",
    icon: Sparkles,
    tone: "bg-[#EAF3FF] text-[#256FC1]",
    rows: [
      { label: "활동", value: "적은 날 다수" },
      { label: "식사", value: "패턴 변화" },
      { label: "치료 반응", value: "긍정적" },
      { label: "관리자 확인", value: "04/02 활동 집중" },
    ],
  },
];

export function CareRecordInsights() {
  return (
    <AdminCard className="p-5 lg:p-6">
      <CardHeader
        title="장기요양급여 제공기록지 후보 요소"
        action={<span className="text-[12.5px] text-[#7A8898]">팀 검토용 전체 카드</span>}
      />
      <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {insightCards.map((card) => {
          const Icon = card.icon;
          return (
            <section key={card.title} className="flex min-h-[250px] flex-col border border-[#D8DEE8] bg-[#FAFBFC] p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11.5px] text-[#7A8898]">{card.eyebrow}</span>
                  <h3 className="mt-1 text-[16px] text-[#172033]" style={{ fontWeight: 800 }}>
                    {card.title}
                  </h3>
                </div>
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center ${card.tone}`}>
                  <Icon className="h-[18px] w-[18px]" />
                </span>
              </div>

              <dl className="mt-4 space-y-2.5">
                {card.rows.map((row) => (
                  <div key={`${card.title}-${row.label}`} className="grid grid-cols-[86px_minmax(0,1fr)] gap-2 text-[12.5px]">
                    <dt className="text-[#7A8898]">{row.label}</dt>
                    <dd className="min-w-0 truncate text-[#263247]" style={{ fontWeight: 720 }}>
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>

              {card.summary ? (
                <p className="mt-auto pt-4 text-[12px] leading-relaxed text-[#687383]">{card.summary}</p>
              ) : null}
            </section>
          );
        })}
      </div>
    </AdminCard>
  );
}
