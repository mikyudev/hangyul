import { ArrowRight, FileSpreadsheet, UploadCloud, UsersRound } from "lucide-react";
import { AdminCard, CardHeader } from "./ui";

const uploadCards = [
  {
    title: "입소자 엑셀",
    desc: "이름, 생년월일, 등급, 호실, 입소일을 한 번에 정리합니다.",
    icon: FileSpreadsheet,
    meta: "최근 업로드 없음",
    action: "입소자 파일 선택",
  },
  {
    title: "보호자 엑셀",
    desc: "보호자 연락처, 관계, 수신 채널을 입소자와 연결합니다.",
    icon: UsersRound,
    meta: "입소자 등록 후 권장",
    action: "보호자 파일 선택",
  },
];

export function DataUploadPanel() {
  return (
    <AdminCard className="p-5 lg:p-6">
      <CardHeader
        title="기본 데이터 등록"
        action={
          <a
            href="/admin/residents"
            className="inline-flex h-9 items-center gap-1.5 bg-[#F1F3F5] px-3 text-[12.5px] text-[#687383] transition hover:bg-[#E5E9EF] hover:text-[#263247]"
            style={{ fontWeight: 760 }}
          >
            View all
            <ArrowRight className="h-3.5 w-3.5" />
          </a>
        }
      />

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {uploadCards.map((card) => {
          const Icon = card.icon;
          return (
            <section key={card.title} className="border border-[#D8DEE8] bg-[#FAFBFC] p-4">
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center border border-[#D8E7DB] bg-white text-[#3F7251]">
                  <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-[15px] text-[#172033]" style={{ fontWeight: 780 }}>
                    {card.title}
                  </h3>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-[#687383]">{card.desc}</p>
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-[12px] text-[#8A95A4]">{card.meta}</span>
                <label className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 border border-[#263247] bg-white px-3 text-[12.5px] text-[#263247] transition hover:bg-[#F4F6F8]">
                  <UploadCloud className="h-3.5 w-3.5" />
                  <span style={{ fontWeight: 760 }}>{card.action}</span>
                  <input type="file" accept=".xlsx,.xls,.csv" className="sr-only" />
                </label>
              </div>
            </section>
          );
        })}
      </div>

      <a
        href="/admin/residents"
        className="mt-4 flex items-center justify-between bg-[#F4F6F8] px-4 py-3 text-[13px] text-[#687383] transition hover:bg-[#E8ECF2] hover:text-[#263247]"
        style={{ fontWeight: 720 }}
      >
        등록된 입소자와 보호자 전체 목록 관리
        <span className="inline-flex items-center gap-1">
          View all
          <ArrowRight className="h-4 w-4" />
        </span>
      </a>
    </AdminCard>
  );
}
