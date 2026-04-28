import { AlertTriangle, CheckCircle2, Sparkles, UsersRound } from "lucide-react";
import { WorkflowCard } from "./workflow-ui";

const stats = [
  { label: "추출 입소자", value: "18명", desc: "3층 생활일지 기준", icon: UsersRound, tone: "blue" },
  { label: "공통 내용 그룹", value: "1개", desc: "12명 묶음 검토 가능", icon: CheckCircle2, tone: "green" },
  { label: "특이사항 그룹", value: "3개", desc: "식사/복약/병원 방문", icon: AlertTriangle, tone: "orange" },
  { label: "검토 필요", value: "5건", desc: "민감 정보 및 누락 확인", icon: Sparkles, tone: "red" },
];

const toneClass = {
  blue: "bg-[#EEF6FF] text-[#256FC1]",
  green: "bg-[#EDF7F1] text-[#4E8061]",
  orange: "bg-[#FFF6E8] text-[#B7761F]",
  red: "bg-[#FFF0F0] text-[#C75454]",
};

export function ExtractionSummary() {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {stats.map((stat) => (
        <WorkflowCard key={stat.label} className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[14px] text-[#667486]">{stat.label}</p>
              <div className="mt-2 text-[34px] leading-none tracking-[-0.05em] text-[#14233A]" style={{ fontWeight: 820 }}>
                {stat.value}
              </div>
            </div>
            <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${toneClass[stat.tone as keyof typeof toneClass]}`}>
              <stat.icon className="h-6 w-6" />
            </span>
          </div>
          <p className="mt-4 text-[13px] leading-relaxed text-[#7A8898]">{stat.desc}</p>
        </WorkflowCard>
      ))}
    </div>
  );
}
