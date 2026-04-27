const steps = [
  "로그인 / 회원가입",
  "최초 온보딩",
  "입소자 등록",
  "보호자 등록",
  "기본 데이터 구축",
  "파일 업로드",
  "AI 텍스트 추출 및 정제",
  "데이터 분석 결과 확인",
  "편집 및 미리보기",
  "공통 요소 그룹화 / 민감 정보 수정",
  "사진 업로드 및 임시 저장",
  "최종 알림톡 송신",
];

export function FlowSection() {
  return (
    <section id="flow" data-section-reveal className="bg-[#F4F6F2] py-28">
      <div className="mx-auto max-w-[1280px] px-8">
        <div data-section-heading className="mx-auto max-w-2xl text-center">
          <span className="text-[12px] uppercase tracking-[0.18em] text-[#4F7A6A]">
            Service Flow
          </span>
          <h2
            className="mt-3 tracking-tight text-[#1E2A24]"
            style={{ fontSize: "38px", lineHeight: 1.2, fontWeight: 500, letterSpacing: "-0.01em" }}
          >
            업로드에서 알림톡까지,
            <br />
            매끄럽게 이어지는 흐름
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-[#4B5A52]">
            복잡한 기록 작업을 단순한 12단계의 이야기로 풀어냅니다.
          </p>
        </div>

        <div className="mt-16 grid gap-4 md:grid-cols-3 lg:grid-cols-4">
          {steps.map((step, i) => (
            <div
              key={step}
              data-reveal-item
              className="rounded-2xl border border-black/5 bg-white p-6 transition-colors hover:border-[#7FA68F]/40"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#EAF1ED] text-[12px] text-[#4F7A6A]" style={{ fontWeight: 600 }}>
                  {String(i + 1).padStart(2, "0")}
                </div>
              </div>
              <p className="mt-4 text-[15px] leading-snug text-[#1E2A24]">{step}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
