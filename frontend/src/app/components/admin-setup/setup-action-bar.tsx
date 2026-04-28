import { ArrowLeft, ArrowRight, RotateCcw, Save } from "lucide-react";

type SetupActionBarProps = {
  isFirstStep: boolean;
  isFinalStep: boolean;
  canContinue: boolean;
  onPrevious: () => void;
  onSave: () => void;
  onReupload: () => void;
  onNext: () => void;
};

export function SetupActionBar({
  isFirstStep,
  isFinalStep,
  canContinue,
  onPrevious,
  onSave,
  onReupload,
  onNext,
}: SetupActionBarProps) {
  return (
    <div className="sticky bottom-0 z-30 border-t border-[#DCE6F2] bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-[1240px] flex-col gap-3 px-5 py-4 sm:px-8 lg:flex-row lg:items-center lg:justify-between">
        <div className="text-[14px] leading-relaxed text-[#667486]">
          업로드한 내용을 확인한 뒤 다음 단계로 진행해 주세요. 실제 등록 전 최종 확인 화면은 이후 단계에서 추가됩니다.
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onPrevious}
            className="inline-flex h-12 items-center gap-2 rounded-2xl border border-[#D8E3EF] bg-white px-5 text-[15px] text-[#4E6074] transition hover:border-[#BBD2EA] hover:text-[#256FC1]"
          >
            <ArrowLeft className="h-4 w-4" />
            {isFirstStep ? "이전" : "이전 단계로"}
          </button>
          <button
            type="button"
            onClick={onSave}
            className="inline-flex h-12 items-center gap-2 rounded-2xl border border-[#D8E3EF] bg-white px-5 text-[15px] text-[#4E6074] transition hover:border-[#BBD2EA] hover:text-[#256FC1]"
          >
            <Save className="h-4 w-4" />
            임시 저장
          </button>
          <button
            type="button"
            onClick={onReupload}
            className="inline-flex h-12 items-center gap-2 rounded-2xl border border-[#D8E3EF] bg-white px-5 text-[15px] text-[#4E6074] transition hover:border-[#BBD2EA] hover:text-[#256FC1]"
          >
            <RotateCcw className="h-4 w-4" />
            다시 업로드
          </button>
          <button
            type="button"
            disabled={!canContinue}
            onClick={onNext}
            className="inline-flex h-12 items-center gap-2 rounded-2xl bg-[#256FC1] px-6 text-[16px] text-white transition hover:bg-[#1F62AD] disabled:cursor-not-allowed disabled:bg-[#B9C7D6]"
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
