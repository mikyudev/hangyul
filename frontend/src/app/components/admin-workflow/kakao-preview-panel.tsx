import { CalendarHeart, Send } from "lucide-react";
import { EvergreenLogoMark } from "../logo-text";
import kakaoSquare from "../../../assets/kakao/kakao-square.svg";
import { SECTION_KEYS, sectionLabels, type SectionKey, type UploadRow } from "./workflow-row-utils";

function KakaoPreview({
  resident,
}: {
  resident?: UploadRow;
}) {
  const isError = resident?.status === "오류";
  const elderName = resident?.name ?? "OOO";
  const guardianName = "보호자";

  const renderSummary = (key: SectionKey) => {
    if (!resident) return "";
    return resident.sections[key].summary;
  };

  const renderNotable = (key: SectionKey) => {
    if (!resident) return "";
    return resident.sections[key].notable;
  };

  return (
    <div className="border border-[#D8DEE8] bg-[#DCE0E4] p-4">
      <div className="mb-3 flex items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white">
          <EvergreenLogoMark className="h-6 w-6" title="한결" />
        </span>
        <p className="text-[13px] text-[#172033]" style={{ fontWeight: 760 }}>
          한결 어르신 안부톡
        </p>
      </div>

      <div className="relative bg-white">
        <span className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-[#3A2D17] text-[9px] text-[#FCE96A]" style={{ fontWeight: 720 }}>
          kakao
        </span>
        <div className="bg-[#FCE96A] px-4 py-2">
          <p className="text-[13.5px] text-[#3A2D17]" style={{ fontWeight: 720 }}>
            알림톡 도착
          </p>
        </div>
        {isError ? (
          <div className="px-4 py-4 text-[13.5px]">
            <p className="text-[#B94A48]">원본 자료 오류로 발송되지 않습니다.</p>
          </div>
        ) : (
          <>
            <div className="flex flex-col items-center gap-1.5 px-4 pb-2 pt-4">
              <CalendarHeart className="h-9 w-9 text-[#3A2D17]" strokeWidth={1.5} />
              <p className="text-[16px] text-[#172033]" style={{ fontWeight: 820 }}>
                오늘 어르신 소식
              </p>
            </div>
            <hr className="mx-4 border-t border-[#E3E7EE]" />
            <div className="space-y-2 px-4 py-3 text-[12.5px] leading-relaxed text-[#172033]">
              <p>
                <span style={{ fontWeight: 720 }}>{guardianName}</span>님, 오늘{" "}
                <span style={{ fontWeight: 720 }}>{elderName}</span> 어르신의 케어 내용입니다.
              </p>
              {SECTION_KEYS.map((key) => {
                const summary = renderSummary(key);
                const notable = renderNotable(key);
                return (
                  <div key={key}>
                    <p className="text-[#172033]" style={{ fontWeight: 720 }}>
                      ▶ {sectionLabels[key]}
                    </p>
                    {summary ? (
                      <p className="mt-0.5 text-[#263247]" style={{ fontWeight: 650 }}>
                        {summary}
                      </p>
                    ) : null}
                    {notable ? (
                      <p className="mt-0.5 text-[#9A3F00]" style={{ fontWeight: 760 }}>
                        {notable}
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function KakaoPreviewPanel({ resident }: { resident?: UploadRow }) {
  return (
    <section className="flex flex-col border border-[#D8DEE8] bg-white shadow-[0_14px_30px_-28px_rgba(20,35,58,0.55)]">
      <header className="flex min-h-[56px] items-center gap-2 border-b border-[#D8DEE8] bg-[#FAFBFC] px-5 py-2">
        <img src={kakaoSquare} alt="" aria-hidden className="h-5 w-5 shrink-0" />
        <h2 className="truncate text-[17px] text-[#172033]" style={{ fontWeight: 780 }}>
          카카오톡 미리보기
        </h2>
        {resident ? (
          <span className="truncate text-[13px] text-[#687383]">
            · {resident.name} 보호자님께 발송
          </span>
        ) : null}
      </header>
      <div className="px-5 pb-5 pt-2">
        {!resident ? (
          <div className="flex min-h-[420px] flex-col items-center justify-center gap-2 border border-dashed border-[#D8DEE8] bg-[#FAFBFC] p-8 text-center">
            <Send className="h-8 w-8 text-[#9AA5B3]" />
            <p className="text-[15px] text-[#4E5866]" style={{ fontWeight: 720 }}>
              미리볼 입소자가 없습니다
            </p>
            <p className="text-[13px] leading-relaxed text-[#7A8898]">
              왼쪽 표에서 입소자를 선택하면 여기에 발송 메시지가 표시됩니다.
            </p>
          </div>
        ) : (
          <KakaoPreview resident={resident} />
        )}
      </div>
    </section>
  );
}
