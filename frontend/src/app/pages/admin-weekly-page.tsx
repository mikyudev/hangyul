import { useMemo, useState } from "react";
import { CalendarDays, Check, ImageIcon, MessageCircle, Send, Sparkles } from "lucide-react";
import { DashboardHeader } from "../components/admin-dashboard/dashboard-header";

type WeeklySource = {
  id: string;
  date: string;
  title: string;
  temp: string;
  activity: string;
  meal: string;
  photos: number;
  note: string;
};

const sources: WeeklySource[] = [
  {
    id: "d-0427",
    date: "2026.04.27",
    title: "일일 안부 안내",
    temp: "36.5°C",
    activity: "원예 활동",
    meal: "식사 안정",
    photos: 8,
    note: "프로그램 참여가 안정적이었고 전반적으로 편안한 하루를 보냈습니다.",
  },
  {
    id: "d-0426",
    date: "2026.04.26",
    title: "식사량 확인 안내",
    temp: "36.7°C",
    activity: "음악 감상",
    meal: "점심 소량",
    photos: 5,
    note: "일부 입소자는 점심 식사량이 적어 저녁 상태를 한 번 더 확인했습니다.",
  },
  {
    id: "d-0425",
    date: "2026.04.25",
    title: "주말 활동 안내",
    temp: "36.4°C",
    activity: "미술 프로그램",
    meal: "식사 양호",
    photos: 12,
    note: "미술 프로그램 사진과 활동 기록을 함께 정리할 수 있습니다.",
  },
  {
    id: "d-0424",
    date: "2026.04.24",
    title: "외래 일정 안내",
    temp: "36.6°C",
    activity: "산책",
    meal: "식사 양호",
    photos: 4,
    note: "외래 일정과 산책 참여 기록을 보호자에게 같이 요약합니다.",
  },
];

function averageTemperature(items: WeeklySource[]) {
  if (items.length === 0) return "-";
  const values = items.map((item) => Number(item.temp.replace("°C", "")));
  const average = values.reduce((sum, value) => sum + value, 0) / values.length;
  return `${average.toFixed(1)}°C`;
}

export function AdminWeeklyPage() {
  const [selectedIds, setSelectedIds] = useState<string[]>(["d-0427", "d-0426", "d-0425"]);
  const selectedSources = useMemo(
    () => sources.filter((source) => selectedIds.includes(source.id)),
    [selectedIds],
  );

  const totalPhotos = selectedSources.reduce((sum, source) => sum + source.photos, 0);
  const activities = Array.from(new Set(selectedSources.map((source) => source.activity))).join(", ");

  const toggleSource = (id: string) => {
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  };

  return (
    <div className="min-h-screen bg-[#F6F6F2] text-[#172033]">
      <DashboardHeader />

      <main className="admin-dashboard-enter">
        <div className="mx-auto max-w-[1320px] space-y-5 px-5 py-7 sm:px-8 lg:py-9">
          <section className="border border-[#D8DEE8] bg-white p-5 shadow-[0_14px_34px_-32px_rgba(20,35,58,0.42)] lg:p-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <div className="inline-flex items-center gap-2 border border-[#D8DEE8] bg-[#FAFBFC] px-3 py-1.5 text-[13px] text-[#263247]">
                  <CalendarDays className="h-4 w-4" />
                  Coming Soon
                </div>
                <h1 className="mt-4 text-[30px] text-[#172033]" style={{ fontWeight: 820 }}>
                  일주일 알림
                </h1>
                <p className="mt-2 max-w-3xl text-[14px] leading-relaxed text-[#596371]">
                  발송기록을 여러 날짜 선택해 체온 변화, 식사 흐름, 활동 사진을 종합하는 추가 기능입니다.
                  다음 배포 전까지는 준비중 화면처럼 유지할 수 있게 구성했습니다.
                </p>
              </div>
              <button
                type="button"
                className="inline-flex h-11 items-center gap-2 bg-[#263247] px-4 text-[14px] text-white opacity-60"
                style={{ fontWeight: 760 }}
                disabled
              >
                <Send className="h-4 w-4" />
                배포 후 활성화 예정
              </button>
            </div>
          </section>

          <div className="grid gap-5 xl:grid-cols-[0.9fr_1.4fr]">
            <section className="border border-[#D8DEE8] bg-white">
              <div className="border-b border-[#D8DEE8] bg-[#FAFBFC] px-5 py-4">
                <p className="text-[12px] uppercase text-[#6E7786]">Source Records</p>
                <h2 className="mt-1 text-[20px] text-[#172033]" style={{ fontWeight: 800 }}>
                  종합할 발송기록 선택
                </h2>
              </div>
              <div className="divide-y divide-[#E3E7EE]">
                {sources.map((source) => {
                  const selected = selectedIds.includes(source.id);
                  return (
                    <button
                      key={source.id}
                      type="button"
                      onClick={() => toggleSource(source.id)}
                      className={`flex w-full gap-3 px-5 py-4 text-left transition ${
                        selected ? "bg-[#EEF1F5]" : "bg-white hover:bg-[#FAFBFC]"
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border ${
                          selected ? "border-[#263247] bg-[#263247] text-white" : "border-[#B8C2D0] bg-white"
                        }`}
                      >
                        {selected ? <Check className="h-3.5 w-3.5" /> : null}
                      </span>
                      <span>
                        <span className="block text-[15px] text-[#172033]" style={{ fontWeight: 780 }}>
                          {source.date} · {source.title}
                        </span>
                        <span className="mt-1 block text-[13px] text-[#596371]">
                          {source.temp} · {source.activity} · 사진 {source.photos}장
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="border border-[#D8DEE8] bg-white">
              <div className="border-b border-[#D8DEE8] bg-[#FAFBFC] px-5 py-4">
                <p className="text-[12px] uppercase text-[#6E7786]">Weekly Preview</p>
                <h2 className="mt-1 text-[20px] text-[#172033]" style={{ fontWeight: 800 }}>
                  보호자 종합 메시지 초안
                </h2>
              </div>
              <div className="grid gap-4 p-5 lg:grid-cols-[minmax(0,1fr)_280px]">
                <div className="space-y-3">
                  <div className="grid gap-3 sm:grid-cols-3">
                    {[
                      ["선택 일수", `${selectedSources.length}일`],
                      ["평균 체온", averageTemperature(selectedSources)],
                      ["활동 사진", `${totalPhotos}장`],
                    ].map(([label, value]) => (
                      <div key={label} className="border border-[#D8DEE8] bg-[#FAFBFC] p-3">
                        <p className="text-[12px] text-[#687383]">{label}</p>
                        <p className="mt-1 text-[22px] text-[#172033]" style={{ fontWeight: 820 }}>
                          {value}
                        </p>
                      </div>
                    ))}
                  </div>
                  <div className="border border-[#D8DEE8] bg-white p-4">
                    <div className="flex items-center gap-2 text-[#263247]">
                      <Sparkles className="h-5 w-5" />
                      <p className="text-[15px]" style={{ fontWeight: 800 }}>
                        자동 요약 예시
                      </p>
                    </div>
                    <p className="mt-3 text-[14px] leading-relaxed text-[#4E5866]">
                      최근 {selectedSources.length}일 동안 평균 체온은 {averageTemperature(selectedSources)} 수준으로
                      안정적이었고, {activities || "선택된 활동"} 기록과 사진 {totalPhotos}장을 함께 정리할 수 있습니다.
                      식사와 활동 흐름을 보호자님이 한 번에 확인할 수 있는 주간 알림장 형태로 발송됩니다.
                    </p>
                  </div>
                </div>

                <div className="bg-[#EEF1F5] p-4">
                  <div className="bg-[#FFF4C7] p-4">
                    <div className="flex items-center gap-2">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#263247] text-white">
                        <MessageCircle className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-[14px] text-[#172033]" style={{ fontWeight: 800 }}>
                          한결 주간 알림
                        </p>
                        <p className="text-[12px] text-[#766B3C]">추가 기능 미리보기</p>
                      </div>
                    </div>
                    <div className="mt-4 bg-white p-3">
                      <p className="text-[13px] leading-relaxed text-[#4E5866]">
                        선택한 발송기록을 바탕으로 이번 주 컨디션, 활동, 사진을 종합한 알림장을 준비했습니다.
                      </p>
                      <div className="mt-3 grid grid-cols-3 gap-2">
                        {[0, 1, 2].map((item) => (
                          <span key={item} className="flex h-14 items-center justify-center bg-[#F4F6F8] text-[#8A98A8]">
                            <ImageIcon className="h-5 w-5" />
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
