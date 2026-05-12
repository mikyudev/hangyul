import { ArrowLeft } from "lucide-react";

type Requirement = "required" | "optional";

type Item = string | { label: string; requirement: Requirement };

type Section = {
  no: number;
  title: string;
  items: Item[];
};

const sections: Section[] = [
  {
    no: 1,
    title: "수집하는 개인정보 항목",
    items: [
      { label: "이름", requirement: "required" },
      { label: "생일", requirement: "required" },
      { label: "출생연도", requirement: "required" },
      { label: "전화번호", requirement: "required" },
      { label: "닉네임", requirement: "optional" },
      { label: "프로필 사진", requirement: "optional" },
      { label: "카카오계정(이메일)", requirement: "optional" },
    ],
  },
  {
    no: 2,
    title: "개인정보 수집 및 이용 목적",
    items: [
      "보호자 본인 확인",
      "시설에 등록된 보호자 정보와의 매칭",
      "보호자-어르신 연결 관계 검증",
      "어르신 돌봄기록 상세 페이지 접근 권한 확인",
    ],
  },
  {
    no: 3,
    title: "보유 및 이용 기간",
    items: [
      "서비스 이용 기간 동안 보관",
      "보호자 연결 해제, 시설 계약 종료, 회원 탈퇴 시 지체 없이 파기",
      "관련 법령에 따라 보관이 필요한 경우 해당 기간 동안 보관",
    ],
  },
  {
    no: 4,
    title: "개인정보 제3자 제공",
    items: [
      "원칙적으로 제3자에게 제공하지 않음",
      "법령에 따른 요청이 있는 경우 예외적으로 제공 가능",
    ],
  },
  {
    no: 5,
    title: "개인정보 처리 위탁",
    items: [
      "카카오 로그인을 통한 본인확인",
      "카카오 알림톡 발송을 위한 메시지 발송 대행사 이용 가능",
    ],
  },
  {
    no: 6,
    title: "이용자의 권리",
    items: ["개인정보 열람, 정정, 삭제, 처리정지 요청 가능"],
  },
];

const protectionOfficer = [
  { label: "담당자명", value: "표경보" },
  { label: "이메일", value: "pyokyungbo@gmail.com" },
  { label: "연락처", value: "010-4763-9397" },
];

export function PrivacyPolicyPage() {
  return (
    <div className="min-h-[var(--app-vh)] bg-white text-[#172033]">
      <header className="border-b border-[#E1E6ED] bg-white">
        <div className="mx-auto flex max-w-[820px] items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <a
            href="/"
            className="inline-flex h-9 items-center gap-2 border border-[#D8E0EA] bg-white px-3 text-[13px] text-[#4E5D70] transition hover:border-[#C7D5E5] hover:bg-[#F8FAFC]"
            style={{ fontWeight: 720 }}
          >
            <ArrowLeft className="h-4 w-4" />
            처음으로
          </a>
          <span className="text-[12px] text-[#8A97A7]">법적 고지</span>
        </div>
      </header>

      <main className="mx-auto max-w-[820px] px-5 py-10 sm:px-8 lg:py-14">
        <h1 className="text-[28px] text-[#172033] sm:text-[32px]" style={{ fontWeight: 820 }}>
          개인정보 처리방침
        </h1>
        <p className="mt-3 text-[13.5px] leading-relaxed text-[#4E5866]">
          한결 서비스는 보호자가 어르신의 돌봄 정보를 안전하게 받아볼 수 있도록 최소한의 개인정보만 수집·이용합니다.
          본 처리방침은 한결이 처리하는 개인정보의 항목과 목적, 보유 기간, 처리 위탁, 이용자의 권리 등을 안내합니다.
        </p>

        <ol className="mt-10 space-y-8">
          {sections.map((section) => (
            <li key={section.no}>
              <h2 className="text-[18px] text-[#172033]" style={{ fontWeight: 780 }}>
                {section.no}. {section.title}
              </h2>
              <ul className="mt-3 space-y-1.5 border-l border-[#E1E6ED] pl-4 text-[14px] leading-relaxed text-[#303A49]">
                {section.items.map((item) => {
                  const isStructured = typeof item !== "string";
                  const label = isStructured ? item.label : item;
                  const requirement = isStructured ? item.requirement : null;
                  return (
                    <li key={label} className="list-disc list-inside marker:text-[#9AA8B8]">
                      <span>{label}</span>
                      {requirement && (
                        <span
                          className={`ml-2 inline-flex items-center border px-1.5 py-0.5 text-[11px] ${
                            requirement === "required"
                              ? "border-[#D9534F] text-[#C9302C]"
                              : "border-[#9AA8B8] text-[#677180]"
                          }`}
                          style={{ fontWeight: 720 }}
                        >
                          {requirement === "required" ? "필수" : "선택"}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}

          <li>
            <h2 className="text-[18px] text-[#172033]" style={{ fontWeight: 780 }}>
              7. 개인정보 보호책임자
            </h2>
            <dl className="mt-3 grid gap-2 border border-[#E1E6ED] bg-[#FAFBFC] px-4 py-4 text-[14px] sm:grid-cols-[120px_1fr]">
              {protectionOfficer.map((row) => (
                <div key={row.label} className="contents">
                  <dt className="text-[13px] text-[#677180]" style={{ fontWeight: 720 }}>
                    {row.label}
                  </dt>
                  <dd className="text-[14px] text-[#303A49]">{row.value}</dd>
                </div>
              ))}
            </dl>
          </li>
        </ol>

        <p className="mt-12 border-t border-[#E1E6ED] pt-5 text-[12px] leading-relaxed text-[#7A8898]">
          본 방침의 변경이 있을 경우 시행일과 변경 내용을 본 페이지를 통해 사전에 안내드립니다.
        </p>
      </main>
    </div>
  );
}
