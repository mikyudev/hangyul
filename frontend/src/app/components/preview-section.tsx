const previews = [
  {
    tag: "01",
    title: "추출 결과 목록 화면",
    desc: "업로드된 기록을 어르신별로 빠르게 확인",
    accent: "bg-[#EAF1ED]",
    panelTitle: "추출 완료",
    panelMetric: "46명 매칭",
    panelRows: ["3층만 보기", "확인 필요 7건", "10명씩 페이지"],
    rows: [
      { title: "김영숙 301호", desc: "식사 양호 · 체온 36.5도", status: "정상" },
      { title: "박정자 302호", desc: "점심 1/2 섭취 · 보호자 통화 기록", status: "확인 필요" },
      { title: "이순례 305호", desc: "혈압 정상 · 수면 7시간", status: "정상" },
    ],
    footer: ["이름 검색", "층 필터", "호실 필터", "상태"],
  },
  {
    tag: "02",
    title: "AI 초안 검토 화면",
    desc: "비슷한 초안을 그룹으로 묶어 빠르게 훑어보기",
    accent: "bg-[#F6EFE3]",
    panelTitle: "AI 검토 큐",
    panelMetric: "4개 그룹",
    panelRows: ["초안 39건", "확인 필요 7건", "상담 노출 3건"],
    rows: [
      { title: "공통 안부 그룹", desc: "전반적으로 양호한 28명", status: "일괄 가능" },
      { title: "식사량 확인 그룹", desc: "점심 섭취량 저하 6명", status: "검토" },
      { title: "상담일지 검토", desc: "보호자 노출 여부 확인", status: "주의" },
    ],
    footer: ["공통 문구", "개별 수정", "민감 정보", "승인"],
  },
  {
    tag: "03",
    title: "편집 / 승인 화면",
    desc: "세부 내용을 다듬고 발송 대기 상태로 전환",
    accent: "bg-[#EEF2F1]",
    panelTitle: "본문 편집",
    panelMetric: "200자 이내",
    panelRows: ["원본 보존", "수정 이력 기록", "사진 첨부 확인"],
    rows: [
      { title: "본문 수정", desc: "따뜻한 표현으로 문장 다듬기", status: "작성 중" },
      { title: "민감 정보 확인", desc: "가족 정보와 상담 내용 검토", status: "필수" },
      { title: "일괄 승인", desc: "검토 완료 35건 발송 큐 등록", status: "가능" },
    ],
    footer: ["임시 저장", "거부", "개별 승인", "전체 승인"],
  },
  {
    tag: "04",
    title: "보호자 메시지 미리보기",
    desc: "발송 전 보호자가 받을 화면을 최종 확인",
    accent: "bg-[#FBEFCF]",
    panelTitle: "알림톡 카드",
    panelMetric: "오늘의 안부",
    panelRows: ["식사 안정", "프로그램 참여", "자세히 보기 링크"],
    rows: [
      { title: "오늘의 안부", desc: "전반적으로 양호해요", status: "표시" },
      { title: "자세히 보기", desc: "식사 · 복약 · 수면 · 특이사항", status: "링크" },
      { title: "수신 거부 안내", desc: "시설 연락 안내 문구 포함", status: "포함" },
    ],
    footer: ["본문", "상세페이지", "수신 안내", "발송 예약"],
  },
];

function StatusPill({ status }: { status: string }) {
  const warning = ["확인 필요", "검토", "주의", "필수"].includes(status);
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-[11px] ${
        warning ? "bg-[#FFF3E1] text-[#996118]" : "bg-[#EAF5EE] text-[#317657]"
      }`}
    >
      {status}
    </span>
  );
}

function ProductMiniScreen({ preview }: { preview: (typeof previews)[number] }) {
  return (
    <div className="mt-6 overflow-hidden rounded-[24px] border border-black/10 bg-gradient-to-br from-[#F7F8F5] to-white">
      <div className="border-b border-black/5 bg-white/80 px-5 py-4">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[#E8C7C7]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#E8DCC7]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#C7D8CC]" />
          <span className="ml-auto rounded-full bg-[#F4F6F2] px-4 py-1.5 text-[11px] text-[#7A8A81]">
            한결 관리자
          </span>
        </div>
      </div>
      <div className="grid min-h-[315px] gap-4 p-5 lg:grid-cols-[0.86fr_1.14fr]">
        <div className={`rounded-[22px] ${preview.accent} p-5`}>
          <span className="rounded-full bg-white/70 px-3 py-1 text-[12px] text-[#4F7A6A]">
            {preview.panelTitle}
          </span>
          <p className="mt-5 text-[26px] tracking-[-0.05em] text-[#1E2A24]" style={{ fontWeight: 780 }}>
            {preview.panelMetric}
          </p>
          <div className="mt-5 space-y-2.5">
            {preview.panelRows.map((row) => (
              <div key={row} className="rounded-2xl bg-white/72 px-4 py-3 text-[13px] text-[#38443E]">
                {row}
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-3">
          {preview.rows.map((row, index) => (
            <div
              key={row.title}
              className="flex items-center gap-3 rounded-[20px] bg-white px-4 py-4 shadow-[0_14px_32px_-28px_rgba(30,42,36,0.25)]"
            >
              <span className={`flex h-10 w-10 items-center justify-center rounded-2xl ${preview.accent} text-[13px] text-[#4B5A52]`} style={{ fontWeight: 760 }}>
                {index + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] text-[#1E2A24]" style={{ fontWeight: 760 }}>
                  {row.title}
                </span>
                <span className="mt-1 block truncate text-[12px] text-[#6A766F]">
                  {row.desc}
                </span>
              </span>
              <StatusPill status={row.status} />
            </div>
          ))}

          <div className="mt-auto rounded-[20px] border border-[#E1E8E2] bg-white p-3">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {preview.footer.map((item) => (
                <span
                  key={item}
                  className="rounded-xl bg-[#F4F6F2] px-3 py-2 text-center text-[11px] text-[#4B5A52]"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PreviewSection() {
  return (
    <section data-section-reveal className="mx-auto max-w-[1280px] px-5 py-28 sm:px-8">
      <div data-section-heading className="mx-auto max-w-2xl text-center">
        <span className="text-[12px] uppercase tracking-[0.18em] text-[#4F7A6A]">
          Product Preview
        </span>
        <h2
          className="mt-3 tracking-tight text-[#1E2A24]"
          style={{ fontSize: "38px", lineHeight: 1.2, fontWeight: 500, letterSpacing: "-0.01em" }}
        >
          실제 화면에서 만나는 한결
        </h2>
      </div>

      <div className="mt-14 grid gap-6 md:grid-cols-2">
        {previews.map((preview) => (
          <div
            key={preview.tag}
            data-reveal-item
            className="rounded-[32px] border border-black/5 bg-white p-6 shadow-[0_24px_70px_-54px_rgba(30,42,36,0.25)]"
          >
            <div className="flex items-start justify-between gap-5">
              <div>
                <div className="text-[12px] tracking-[0.18em] text-[#7B8A83]">
                  SCREEN {preview.tag}
                </div>
                <h3 className="mt-2 text-[26px] tracking-[-0.05em] text-[#1E2A24]" style={{ fontWeight: 760 }}>
                  {preview.title}
                </h3>
                <p className="mt-2 text-[15px] text-[#4B5A52]">{preview.desc}</p>
              </div>
              <div className="flex gap-1.5 pt-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#E8C7C7]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#E8DCC7]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#C7D8CC]" />
              </div>
            </div>
            <ProductMiniScreen preview={preview} />
          </div>
        ))}
      </div>
    </section>
  );
}
