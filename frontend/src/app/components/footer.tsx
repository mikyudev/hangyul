import { LogoText } from "./logo-text";

const policyLinks = [
  { label: "이용약관", href: "#terms" },
  { label: "개인정보처리방침", href: "/privacy-policy", strong: true },
];

const companyInfo = [
  { label: "상호", value: "한결서원" },
  { label: "대표자", value: "표경보" },
  { label: "주소", value: "부산광역시 강서구 명지오션시티9로 50" },
  {
    label: "사업자등록번호",
    value: "418-14-75126",
    action: {
      label: "사업자정보확인",
      href: "https://www.ftc.go.kr/bizCommPop.do?wrkr_no=4181475126",
    },
  },
  { label: "업종", value: "응용 소프트웨어 개발 및 공급업" },
  { label: "통신판매업신고번호", value: "0116-341-5152-404" },
  { label: "호스팅서비스 제공자", value: " Amazon Web Services, Inc." },
];

export function Footer() {
  return (
    <footer className="border-t border-[#DDD9CE] bg-white text-[#111813]">
      <div className="mx-auto max-w-[1280px] px-6 py-10 sm:px-8 lg:px-10">
        <div className="flex flex-col gap-6 border-b border-[#DDD9CE] pb-8 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="text-[13px] text-[#71766F]">
              요양시설 소식 관리 플랫폼
            </p>
            <LogoText
              withMark
              className="mt-2 text-[28px] leading-tight text-[#111813]"
              markClassName="h-9 w-9"
              textClassName="tracking-[-0.03em]"
            />
          </div>

          <nav
            aria-label="푸터 정책 링크"
            className="flex flex-wrap gap-x-5 gap-y-2"
          >
            {policyLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="text-[15px] text-[#111813] underline underline-offset-4 transition-colors hover:text-[#4F7A6A]"
                style={{ fontWeight: link.strong ? 800 : undefined }}
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>

        <div className="grid gap-8 py-8 lg:grid-cols-[minmax(0,1.7fr)_minmax(280px,0.8fr)]">
          <section aria-labelledby="company-info-title">
            <h3
              id="company-info-title"
              className="text-[16px]"
              style={{ fontWeight: 700 }}
            >
              회사 정보
            </h3>
            <dl className="mt-4 grid gap-x-8 gap-y-3 text-[14px] leading-relaxed text-[#626860] sm:grid-cols-2">
              {companyInfo.map((item) => (
                <div key={item.label} className="flex flex-col gap-0.5">
                  <dt className="text-[12px] text-[#8A8E87]">{item.label}</dt>
                  <dd className="text-[#4A5049]">
                    <span>{item.value}</span>
                    {item.action ? (
                      <a
                        href={item.action.href}
                        target="_blank"
                        rel="noreferrer"
                        className="ml-2 inline-flex text-[#111813] underline underline-offset-4 transition-colors hover:text-[#4F7A6A]"
                      >
                        {item.action.label}
                      </a>
                    ) : null}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <section
            aria-labelledby="customer-center-title"
            className="border-t border-[#DDD9CE] pt-8 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0"
          >
            <h3
              id="customer-center-title"
              className="text-[16px]"
              style={{ fontWeight: 700 }}
            >
              고객센터
            </h3>
            <div className="mt-4 space-y-3 text-[14px] leading-relaxed text-[#626860]">
              <p>
                이메일{" "}
                <a
                  href="mailto:pyokyungbo@gmail.com"
                  className="text-[#111813] underline underline-offset-4 transition-colors hover:text-[#4F7A6A]"
                >
                  pyokyungbo@gmail.com
                </a>
              </p>
              <p>
                운영시간: 평일 10:00~18:00
                <br />
                점심 12:00~13:00, 주말·공휴일 휴무
              </p>
            </div>
          </section>
        </div>

        <div className="flex flex-col gap-3 border-t border-[#DDD9CE] pt-6 text-[13px] text-[#71766F] md:flex-row md:items-center md:justify-between">
          <p>Copyright © 한결서원. All rights reserved.</p>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {policyLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className={`underline underline-offset-4 transition-colors hover:text-[#4F7A6A] ${
                  link.strong ? "text-[#111813]" : ""
                }`}
                style={{ fontWeight: link.strong ? 800 : undefined }}
              >
                {link.label}
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
