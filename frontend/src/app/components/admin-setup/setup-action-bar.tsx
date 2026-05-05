import { ArrowLeft, ArrowRight, RotateCcw, Save, SkipForward } from "lucide-react";

type SetupActionBarProps = {
  isFirstStep: boolean;
  isFinalStep: boolean;
  canContinue: boolean;
  onPrevious: () => void;
  onSave: () => void;
  onReupload: () => void;
  onNext: () => void;
  onSkip?: () => void;
};

export function SetupActionBar({
  isFirstStep,
  isFinalStep,
  canContinue,
  onPrevious,
  onSave,
  onReupload,
  onNext,
  onSkip,
}: SetupActionBarProps) {
  return (
    <div className="sticky bottom-0 z-30 border-t border-[#D8DEE8] bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-[1320px] flex-col gap-3 px-5 py-3 sm:px-8 lg:flex-row lg:items-center lg:justify-between">
        <div className="text-[13px] leading-relaxed text-[#687383]">
          업로드한 내용을 확인한 뒤 다음 단계로 진행해 주세요. 실제 등록 전 최종 확인 화면은 이후 단계에서 추가됩니다.
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onPrevious}
            className="inline-flex h-10 items-center gap-2 border border-[#C9D1DC] bg-white px-4 text-[14px] text-[#4E5866] transition hover:bg-[#F4F6F8]"
          >
            <ArrowLeft className="h-4 w-4" />
            {isFirstStep ? "이전" : "이전 단계로"}
          </button>
          <button
            type="button"
            onClick={onSave}
            className="inline-flex h-10 items-center gap-2 border border-[#C9D1DC] bg-white px-4 text-[14px] text-[#4E5866] transition hover:bg-[#F4F6F8]"
          >
            <Save className="h-4 w-4" />
            임시 저장
          </button>
          <button
            type="button"
            onClick={onReupload}
            className="inline-flex h-10 items-center gap-2 border border-[#C9D1DC] bg-white px-4 text-[14px] text-[#4E5866] transition hover:bg-[#F4F6F8]"
          >
            <RotateCcw className="h-4 w-4" />
            다시 업로드
          </button>
          {onSkip ? (
            <button
              type="button"
              onClick={onSkip}
              className="inline-flex h-10 items-center gap-2 border border-[#C9D1DC] bg-white px-4 text-[14px] text-[#4E5866] transition hover:bg-[#F4F6F8]"
              title="DB 미연결 환경에서 업로드 없이 다음 단계로 이동"
            >
              <SkipForward className="h-4 w-4" />
              건너뛰기
            </button>
          ) : null}
          <button
            type="button"
            disabled={!canContinue}
            onClick={onNext}
            className="inline-flex h-10 items-center gap-2 bg-[#263247] px-5 text-[14px] text-white transition hover:bg-[#172033] disabled:cursor-not-allowed disabled:bg-[#B9C7D6]"
            style={{ fontWeight: 720 }}
          >
            {isFinalStep ? "등록 완료" : "다음 단계로"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
