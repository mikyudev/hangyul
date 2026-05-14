import { ArrowLeft } from "lucide-react";

type PolicyBlock = {
  no: string;
  title: string;
  law?: string;
  content: Array<
    | { type: "paragraph"; text: string }
    | { type: "notice"; text: string }
    | { type: "bullets"; items: string[] }
    | { type: "subheading"; text: string }
    | { type: "definition"; rows: Array<{ label: string; value: string }> }
  >;
};

const effectiveDate = "2026.05.14";

const policyBlocks: PolicyBlock[] = [
  {
    no: "1",
    title: "개인정보의 처리 목적",
    law: "「개인정보 보호법」 제30조 제1항 제1호",
    content: [
      {
        type: "paragraph",
        text: '운영자는 요양원(이하 "시설")으로부터 개인정보 처리 업무를 위탁받은 수탁자로서, 다음 목적 범위 내에서 개인정보를 처리합니다.',
      },
      {
        type: "bullets",
        items: [
          "어르신의 요양·건강 정보 정리 및 보호자 전달",
          "카카오 알림톡 기반 보호자 통지 서비스 제공",
          "서비스 운영, 인증 및 보안 유지",
        ],
      },
      { type: "notice", text: "※ 보호자 동의 수집 및 법적 책임은 시설(위탁자)에 있습니다." },
    ],
  },
  {
    no: "2",
    title: "처리하는 개인정보의 항목",
    law: "「개인정보 보호법」 제30조 제1항 제2호",
    content: [
      { type: "subheading", text: "① 어르신 (정보주체 A)" },
      {
        type: "bullets",
        items: [
          "일반정보: 이름, 생년월일, 방번호",
          "요양기록: 식사, 활동, 컨디션 등",
          "건강정보(민감정보): 혈압, 체온, 인지 변화 등",
          "사진: 활동 사진(얼굴 포함 가능)",
        ],
      },
      { type: "subheading", text: "② 보호자 (정보주체 B)" },
      {
        type: "bullets",
        items: [
          "이름, 휴대폰번호",
          "카카오 식별자(kakao_uid) — 카카오 OAuth 본인 인증 시 카카오로부터 제공받음",
        ],
      },
      { type: "subheading", text: "③ 시설 직원" },
      { type: "bullets", items: ["이름, 이메일, 비밀번호(bcrypt 해싱)"] },
    ],
  },
  {
    no: "3",
    title: "개인정보의 처리 및 보유 기간",
    law: "「개인정보 보호법」 제30조 제1항 제3호",
    content: [
      { type: "paragraph", text: "운영자는 다음 기간 동안 개인정보를 처리·보유합니다." },
      {
        type: "bullets",
        items: [
          "위탁계약 종료 후 30일 또는 어르신 퇴소 후 1년 중 빠른 시점까지",
          "단, 사진은 등록일로부터 40일 후 자동 삭제",
        ],
      },
      { type: "paragraph", text: "법령에 따른 보존 필요 시 해당 기간 동안 보관할 수 있습니다." },
    ],
  },
  {
    no: "4",
    title: "개인정보의 제3자 제공",
    law: "「개인정보 보호법」 제30조 제1항 제3호, 제17조",
    content: [
      {
        type: "paragraph",
        text: "운영자는 원칙적으로 개인정보를 제3자에게 제공하지 않습니다. 다만, 다음의 경우는 예외로 합니다.",
      },
      {
        type: "bullets",
        items: ["정보주체의 동의를 받은 경우 (「개인정보 보호법」 제17조 제1항 제1호)", "법령에 따른 경우"],
      },
      { type: "notice", text: "※ 카카오는 본인 인증 OAuth 제공자이며, 운영자와 개인정보 제공 또는 위·수탁 관계가 아닙니다." },
    ],
  },
  {
    no: "5",
    title: "개인정보 처리의 위탁 (재위탁 포함)",
    law: "「개인정보 보호법」 제30조 제1항 제4호, 제26조",
    content: [
      {
        type: "paragraph",
        text: "운영자는 시설로부터 위탁받은 개인정보 처리 업무 중 일부를 다음과 같이 재위탁하고 있습니다.",
      },
      { type: "subheading", text: "① 위탁 관계 (운영자가 수탁자)" },
      {
        type: "bullets",
        items: [
          "위탁자: 각 요양시설",
          "수탁자: 한결서원",
          "위탁 업무: 요양기록 정리, 보호자 알림톡 발송, 데이터 저장·관리",
        ],
      },
      { type: "subheading", text: "② 재위탁 관계 (운영자가 재위탁자)" },
      {
        type: "bullets",
        items: [
          "재수탁자: OpenAI, L.L.C. (미국 캘리포니아)",
          "재위탁 업무: LLM 기반 요양기록 정제 처리",
        ],
      },
      {
        type: "paragraph",
        text: "운영자는 「개인정보 보호법」 제26조에 따라 위탁 업무의 안전한 처리를 위한 관리·감독을 수행합니다.",
      },
    ],
  },
  {
    no: "6",
    title: "개인정보의 국외 이전",
    law: "「개인정보 보호법」 제30조 제1항 제5호, 제28조의8 제2항",
    content: [
      { type: "paragraph", text: "운영자는 다음과 같이 개인정보를 국외로 이전합니다." },
      {
        type: "bullets",
        items: [
          "이전 항목: 요양기록 중 ‘특이사항’ 항목의 텍스트 (어르신·보호자·직원의 식별정보는 함께 이전되지 않음)",
          "이전 국가: 미국 (캘리포니아)",
          "이전 일시 및 방법: API 호출 시점마다 / HTTPS 암호화 통신",
          "이전받는 자: OpenAI, L.L.C. (미국 델라웨어 법인, 본사: 1455 3rd Street, San Francisco, CA 94158, 연락처: privacy@openai.com)",
          "이용 목적: 요양기록 정제 처리",
          "보유 기간: API 호출 후 30일 이내 자동 파기 (모델 학습에 사용되지 않음. OpenAI 공식 데이터 정책 기준)",
        ],
      },
      { type: "paragraph", text: "정보주체는 시설 또는 운영자 고객센터를 통해 열람·정정·삭제·처리정지를 요구할 수 있습니다." },
    ],
  },
  {
    no: "7",
    title: "개인정보의 파기 절차 및 방법",
    law: "「개인정보 보호법」 제30조 제1항 제6호, 제21조",
    content: [
      { type: "paragraph", text: "운영자는 개인정보 보유기간 경과 또는 처리 목적 달성 시 지체 없이 파기합니다." },
      { type: "bullets", items: ["전자적 파일: 복구 불가능한 방법으로 삭제", "종이 문서: 분쇄 또는 소각"] },
    ],
  },
  {
    no: "8",
    title: "정보주체의 권리·의무 및 행사 방법",
    law: "「개인정보 보호법」 제30조 제1항 제7호, 제35조 ~ 제37조",
    content: [
      { type: "paragraph", text: "정보주체는 다음 권리를 행사할 수 있습니다." },
      { type: "bullets", items: ["개인정보 열람 요구", "정정·삭제 요구", "처리정지 요구"] },
      { type: "paragraph", text: "권리 행사는 시설 또는 운영자 고객센터를 통해 가능하며, 운영자는 10일 이내 처리합니다." },
    ],
  },
  {
    no: "9",
    title: "개인정보의 안전성 확보 조치",
    law: "「개인정보 보호법」 제29조, 동법 시행령 제30조",
    content: [
      { type: "paragraph", text: "운영자는 다음과 같은 안전조치를 시행합니다." },
      {
        type: "bullets",
        items: [
          "HTTPS 통신 암호화",
          "카카오 OAuth 2.0 기반 본인 인증",
          "JWT 토큰 기반 세션 관리 (Redis 기반)",
          "비밀번호 bcrypt 해싱",
          "시설별 데이터 격리(facility_id)",
          "접근 로그 및 감사 로그 관리",
          "LLM 전송 시 식별정보 분리: ‘특이사항’ 항목 텍스트만 전송하며, 어르신·보호자·직원의 식별정보는 함께 전송하지 않음",
        ],
      },
    ],
  },
  {
    no: "10",
    title: "개인정보 자동 수집 장치(쿠키 등)의 설치·운영 및 거부",
    law: "「개인정보 보호법」 제30조 제1항 제8호",
    content: [
      { type: "paragraph", text: "운영자는 쿠키를 사용하지 않습니다." },
      { type: "notice", text: "※ 향후 쿠키를 사용하게 될 경우 별도로 안내합니다." },
    ],
  },
  {
    no: "10-1",
    title: "기타 (해당 없음 사항)",
    content: [
      { type: "paragraph", text: "본 서비스는 다음 사항에 해당되지 않습니다." },
      {
        type: "bullets",
        items: ["가명정보 처리: 해당 없음", "영상정보처리기기(CCTV) 운영: 해당 없음", "행태정보 수집 및 맞춤형 광고: 해당 없음"],
      },
    ],
  },
  {
    no: "11",
    title: "개인정보 보호책임자",
    law: "「개인정보 보호법」 제30조 제1항 제9호, 제31조",
    content: [
      {
        type: "definition",
        rows: [
          { label: "성명", value: "표경보" },
          { label: "직책", value: "대표자 / 개인정보 보호책임자" },
          { label: "이메일", value: "pyokyungbo@gmail.com" },
        ],
      },
      {
        type: "paragraph",
        text: "정보주체는 위 보호책임자에게 개인정보 보호와 관련된 문의·불만·권리행사 등을 요청할 수 있습니다. 운영자는 이에 대해 지체없이 답변합니다.",
      },
    ],
  },
  {
    no: "12",
    title: "권익침해 구제 방법",
    law: "「개인정보 보호법」 제30조 제1항 제10호",
    content: [
      { type: "paragraph", text: "정보주체는 아래 기관에 분쟁 해결이나 상담을 요청할 수 있습니다." },
      {
        type: "definition",
        rows: [
          { label: "개인정보분쟁조정위원회", value: "(국번없이) 1833-6972 / www.kopico.go.kr" },
          { label: "개인정보침해신고센터", value: "(국번없이) 118 / privacy.kisa.or.kr" },
          { label: "대검찰청 사이버범죄수사단", value: "(국번없이) 1301 / www.spo.go.kr" },
          { label: "경찰청 사이버수사국", value: "(국번없이) 182 / ecrm.police.go.kr" },
        ],
      },
    ],
  },
  {
    no: "13",
    title: "개인정보 처리방침의 변경",
    law: "「개인정보 보호법」 제30조 제1항 제11호",
    content: [
      {
        type: "paragraph",
        text: "본 처리방침은 변경 시 변경 사항의 시행 7일 전부터 본 서비스 또는 별도 공지 채널을 통해 공지합니다.",
      },
      {
        type: "bullets",
        items: [`본 처리방침 시행일자: ${effectiveDate}`, "이전 처리방침 시행일자: 해당 없음 (최초 시행)"],
      },
    ],
  },
];

function goBack() {
  if (window.history.length > 1) {
    window.history.back();
    return;
  }
  window.location.assign("/");
}

function PolicyContent({ block }: { block: PolicyBlock }) {
  return (
    <section className="border border-[#D8DEE8] bg-white px-5 py-5 sm:px-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
        <h2 className="text-[18px] leading-snug text-[#172033]" style={{ fontWeight: 820 }}>
          {block.no}. {block.title}
        </h2>
        {block.law ? <p className="text-[12px] leading-relaxed text-[#7A8898]">{block.law}</p> : null}
      </div>
      <div className="mt-4 space-y-3 text-[14px] leading-relaxed text-[#303A49]">
        {block.content.map((item, index) => {
          if (item.type === "paragraph") {
            return <p key={index}>{item.text}</p>;
          }
          if (item.type === "notice") {
            return (
              <p key={index} className="border-l-2 border-[#6B8FC1] bg-[#F7FAFE] px-3 py-2 text-[#4E6074]">
                {item.text}
              </p>
            );
          }
          if (item.type === "subheading") {
            return (
              <p key={index} className="pt-1 text-[#172033]" style={{ fontWeight: 760 }}>
                {item.text}
              </p>
            );
          }
          if (item.type === "definition") {
            return (
              <dl key={index} className="grid gap-2 border border-[#E6EBF2] bg-[#FAFBFC] px-4 py-4 sm:grid-cols-[180px_1fr]">
                {item.rows.map((row) => (
                  <div key={row.label} className="contents">
                    <dt className="text-[#667386]" style={{ fontWeight: 760 }}>
                      {row.label}
                    </dt>
                    <dd className="min-w-0 break-words text-[#303A49]">{row.value}</dd>
                  </div>
                ))}
              </dl>
            );
          }
          return (
            <ul key={index} className="space-y-1.5 pl-4">
              {item.items.map((bullet) => (
                <li key={bullet} className="list-disc marker:text-[#9AA8B8]">
                  {bullet}
                </li>
              ))}
            </ul>
          );
        })}
      </div>
    </section>
  );
}

export function PrivacyPolicyPage() {
  return (
    <div className="min-h-[var(--app-vh)] bg-[#F7F8FA] text-[#172033]">
      <header className="border-b border-[#E1E6ED] bg-white">
        <div className="mx-auto flex max-w-[1120px] justify-end px-5 py-4 sm:px-8">
          <button
            type="button"
            onClick={goBack}
            className="inline-flex h-10 items-center gap-2 border border-[#D8E0EA] bg-white px-3 text-[13px] text-[#4E5D70] transition hover:border-[#C7D5E5] hover:bg-[#F8FAFC]"
            style={{ fontWeight: 760 }}
          >
            <ArrowLeft className="h-4 w-4" />
            뒤로가기
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-[1120px] px-5 py-8 sm:px-8 lg:py-12">
        <section className="border border-[#D8DEE8] bg-white px-6 py-7 sm:px-8">
          <p className="text-[13px] text-[#6B7A90]" style={{ fontWeight: 760 }}>
            요양원 - 보호자 정보 연결 서비스 「한결」
          </p>
          <h1 className="mt-2 text-[30px] leading-tight text-[#172033] sm:text-[36px]" style={{ fontWeight: 860 }}>
            개인정보 처리방침
          </h1>
          <p className="mt-4 max-w-[880px] text-[14px] leading-relaxed text-[#4E5866]">
            한결서원(이하 "운영자")은 「개인정보 보호법」 제30조에 따라 정보주체의 개인정보를 보호하고 권익을 보장하기 위하여 다음과 같이 개인정보 처리방침을 수립·공개합니다.
          </p>
          <p className="mt-3 inline-flex border border-[#C8D3E2] bg-[#F7FAFE] px-3 py-2 text-[13px] text-[#263247]" style={{ fontWeight: 760 }}>
            본 방침은 {effectiveDate}부터 적용됩니다.
          </p>
        </section>

        <div className="mt-5 space-y-4">
          {policyBlocks.map((block) => (
            <PolicyContent key={block.no} block={block} />
          ))}
        </div>
      </main>
    </div>
  );
}
