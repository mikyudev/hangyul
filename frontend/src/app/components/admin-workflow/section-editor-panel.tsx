import { CheckCircle2, ChevronLeft, ChevronRight, CircleSlash, MessageCircle } from "lucide-react";
import { SectionStateBadge } from "./review-table-parts";
import {
  SECTION_KEYS,
  hasRealNotable,
  sectionLabels,
  type SectionKey,
  type UploadRow,
} from "./workflow-row-utils";

export function SectionEditorPanel({
  selectedResident,
  notablePosition,
  totalNotable,
  onPrevNotable,
  onNextNotable,
  onResidentSectionChange,
}: {
  selectedResident?: UploadRow;
  notablePosition: number;
  totalNotable: number;
  onPrevNotable: () => void;
  onNextNotable: () => void;
  onResidentSectionChange: (residentId: string, key: SectionKey, field: "summary" | "notable", value: string) => void;
}) {
  const isError = selectedResident?.status === "오류";
  const hasNav = totalNotable > 0;

  return (
    <section className="flex flex-col border border-[#D8DEE8] bg-white shadow-[0_14px_30px_-28px_rgba(20,35,58,0.55)]">
      <header className="flex min-h-[56px] flex-wrap items-center justify-between gap-2 border-b border-[#D8DEE8] bg-[#FAFBFC] px-5 py-2">
        <div className="flex items-center gap-2 min-w-0">
          <MessageCircle className="h-5 w-5 shrink-0 text-[#263247]" />
          <h2 className="truncate text-[17px] text-[#172033]" style={{ fontWeight: 780 }}>
            알림톡 내용 편집
          </h2>
          {hasNav ? (
            <span className="text-[13px] tabular-nums text-[#687383]">
              · 특이사항 <span className="text-[#172033]" style={{ fontWeight: 720 }}>{notablePosition || 0}</span> / {totalNotable}
            </span>
          ) : null}
        </div>
        {hasNav ? (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onPrevNotable}
              className="inline-flex h-8 items-center gap-1 border border-[#C9D1DC] bg-white px-2.5 text-[12px] text-[#263247] transition hover:bg-[#F4F6F8]"
              style={{ fontWeight: 720 }}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              이전
            </button>
            <button
              type="button"
              onClick={onNextNotable}
              className="inline-flex h-8 items-center gap-1 border border-[#263247] bg-[#263247] px-2.5 text-[12px] text-white transition hover:bg-[#172033]"
              style={{ fontWeight: 720 }}
            >
              다음
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : null}
      </header>

      <div className="space-y-3 px-5 pb-5 pt-2">
        {!selectedResident ? (
          <div className="flex min-h-[420px] flex-col items-center justify-center gap-2 border border-dashed border-[#D8DEE8] bg-[#FAFBFC] p-8 text-center">
            <CheckCircle2 className="h-9 w-9 text-[#3F7251]" />
            <p className="text-[15px] text-[#4E5866]" style={{ fontWeight: 720 }}>
              검토할 특이사항이 없습니다
            </p>
            <p className="text-[13px] leading-relaxed text-[#7A8898]">
              모든 입소자가 정상 상태입니다. 그대로 발송하시거나 표에서 다른 입소자를 직접 선택할 수 있습니다.
            </p>
          </div>
        ) : isError ? (
          <div className="border border-[#E8C8C6] bg-[#FCEEEE] p-4">
            <p className="text-[18px] text-[#172033]" style={{ fontWeight: 800 }}>
              {selectedResident.name}
            </p>
            <div className="mt-2 flex items-start gap-2 text-[13px] leading-relaxed text-[#B94A48]">
              <CircleSlash className="mt-0.5 h-4 w-4 shrink-0" />
              <p>
                원본 자료에 오류가 있어 보호자에게 발송되지 않습니다. 문서를 다시 업로드해 주세요.
              </p>
            </div>
          </div>
        ) : (
          <>
            <div>
              <p className="text-[20px] text-[#172033]" style={{ fontWeight: 820 }}>
                {selectedResident.name}
              </p>
              <div className="mt-2.5 space-y-2">
                {SECTION_KEYS.map((key) => {
                  const section = selectedResident.sections[key];
                  // 색상은 실제 특이사항(백엔드 fallback 제외) 유무로 결정.
                  // 텍스트박스는 항상 표시하며 버튼 없이 직접 수정만 허용.
                  const hasNotable = hasRealNotable(section);
                  return (
                    <section
                      key={key}
                      className={`border ${
                        hasNotable ? "border-[#E1B05A] bg-[#FFFAEC]" : "border-[#E3E7EE] bg-white"
                      }`}
                    >
                      <header className="flex items-center justify-between px-4 py-2.5">
                        <span className="text-[15px] text-[#172033]" style={{ fontWeight: 720 }}>
                          {sectionLabels[key]}
                        </span>
                        <SectionStateBadge section={section} disabled={false} withLabel />
                      </header>
                      <div className="space-y-3 border-t border-[#E3E7EE] bg-white p-4">
                        <div>
                          <span className="block text-[12.5px] text-[#7A8898]" style={{ fontWeight: 720 }}>
                            요약
                          </span>
                          <p className="mt-1 text-[14px] leading-relaxed text-[#4E5866]">
                            {section.summary}
                          </p>
                        </div>
                        <label className="block">
                          <span className="mb-1.5 block text-[12.5px] text-[#334155]" style={{ fontWeight: 800 }}>
                            특이사항 (직접 수정 가능)
                          </span>
                          <textarea
                            value={section.notable}
                            onChange={(event) =>
                              onResidentSectionChange(
                                selectedResident.id,
                                key,
                                "notable",
                                event.target.value,
                              )
                            }
                            className="min-h-[96px] w-full resize-none border-2 border-[#475569] bg-white p-2.5 text-[14px] leading-relaxed text-[#182235] outline-none transition focus:border-[#1F2937] focus:ring-2 focus:ring-[#1F2937]/15"
                            style={{ fontWeight: 700 }}
                          />
                        </label>
                      </div>
                    </section>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
