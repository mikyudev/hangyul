export function LoadingStage({
  fileName,
  progress,
}: {
  fileName?: string;
  progress: number;
}) {
  const safeProgress = Math.max(0, Math.min(progress, 100));

  return (
    <section className="border border-[#D8DEE8] bg-white p-8 sm:p-12">
      <div className="mx-auto flex max-w-[560px] flex-col items-center text-center">
        <div className="relative flex h-32 w-32 items-center justify-center" role="status" aria-label="문서 분석 중">
          <div className="absolute inset-0 rounded-full border-[10px] border-[#E8EDF4]" />
          <div className="absolute inset-0 animate-spin rounded-full border-[10px] border-transparent border-r-[#263247] border-t-[#263247]" />
          <div className="absolute inset-4 rounded-full bg-white shadow-[inset_0_0_0_1px_#E1E6ED]" />
          <span className="relative text-[20px] text-[#172033]" style={{ fontWeight: 820 }}>
            {safeProgress}%
          </span>
        </div>
        <h2 className="mt-5 text-[22px] leading-tight text-[#172033] sm:text-[24px]" style={{ fontWeight: 820 }}>
          문서를 분석하고 있습니다
        </h2>
        <p className="mt-2 text-[13px] leading-relaxed text-[#687383]">
          {fileName ? (
            <>
              <span className="text-[#263247]" style={{ fontWeight: 720 }}>
                {fileName}
              </span>{" "}
              파일을 처리 중입니다. 잠시만 기다려 주세요.
            </>
          ) : (
            "잠시만 기다려 주세요."
          )}
        </p>

        <div className="mt-6 h-2 w-full overflow-hidden bg-[#E8EDF4]">
          <div
            className="h-full bg-[#263247] transition-all duration-300"
            style={{ width: `${safeProgress}%` }}
          />
        </div>
        <p className="mt-2 text-[12px] text-[#7A8898]">{safeProgress}% 완료</p>
      </div>
    </section>
  );
}
