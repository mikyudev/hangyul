import { LogoText } from "../logo-text";
import kakaoBubble from "../../../assets/kakao/kakao-bubble.svg";
import kakaoWordmark from "../../../assets/kakao/kakao-wordmark.svg";

const policyLinks = [
  { label: "이용약관", href: "#terms" },
  { label: "개인정보처리방침", href: "#privacy" },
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
  { label: "통신판매업신고번호", value: "0116-341-5152-404" },
  { label: "호스팅", value: "Amazon Web Services, Inc." },
];

export function AdminFooter() {
  return (
    <footer className="border-t border-[#DDD9CE] bg-white text-[#111813]">
      <div className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8">
        <div className="flex flex-col gap-8 pb-7 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <p className="text-[12px] text-[#8A8E87]">요양시설 소식 관리 플랫폼</p>
            <LogoText
              withMark
              className="mt-1.5 text-[20px] leading-tight text-[#111813]"
              markClassName="h-7 w-7"
              textClassName="tracking-[-0.03em]"
            />
          </div>

          <section
            aria-labelledby="admin-footer-customer-center"
            className="min-w-0 lg:max-w-[320px]"
          >
            <h3
              id="admin-footer-customer-center"
              className="text-[13px] text-[#111813]"
              style={{ fontWeight: 700 }}
            >
              고객센터
            </h3>
            <div className="mt-2 space-y-1.5 text-[12.5px] leading-relaxed text-[#626860]">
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
                <a
                  href="http://pf.kakao.com/_xjWNjX/chat"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 align-middle text-[#3C1E1E] transition hover:opacity-80"
                >
                  <img src={kakaoBubble} alt="" aria-hidden className="h-4 w-4" />
                  <img src={kakaoWordmark} alt="kakaotalk" className="h-3 w-auto" />
                  <span className="underline underline-offset-4">상담하러 가기</span>
                </a>
              </p>
              <p>
                평일 10:00~18:00 (점심 12:00~13:00) · 주말·공휴일 휴무
              </p>
            </div>
          </section>
        </div>

        <section aria-labelledby="admin-footer-company-info" className="border-t border-[#E5E1D6] pt-6">
          <h3
            id="admin-footer-company-info"
            className="text-[13px] text-[#111813]"
            style={{ fontWeight: 700 }}
          >
            회사 정보
          </h3>
          <dl className="mt-3 grid gap-x-8 gap-y-2 text-[12.5px] leading-relaxed text-[#626860] sm:grid-cols-2 lg:grid-cols-3">
            {companyInfo.map((item) => (
              <div key={item.label} className="flex flex-wrap items-baseline gap-x-2">
                <dt className="text-[11.5px] text-[#8A8E87]">{item.label}</dt>
                <dd className="text-[#4A5049]">
                  <span>{item.value}</span>
                  {item.action ? (
                    <a
                      href={item.action.href}
                      target="_blank"
                      rel="noreferrer"
                      className="ml-1.5 inline-flex text-[#111813] underline underline-offset-4 transition-colors hover:text-[#4F7A6A]"
                    >
                      {item.action.label}
                    </a>
                  ) : null}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <div className="mt-7 flex flex-col gap-2 border-t border-[#E5E1D6] pt-5 text-[12px] text-[#71766F] md:flex-row md:items-center md:justify-between">
          <p>Copyright © 한결서원. All rights reserved.</p>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            {policyLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="underline underline-offset-4 transition-colors hover:text-[#4F7A6A]"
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
