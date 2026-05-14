import { LogoText } from "../logo-text";
import kakaoBubble from "../../../assets/kakao/kakao-bubble.svg";
import kakaoWordmark from "../../../assets/kakao/kakao-wordmark.svg";

const policyLinks = [
  { label: "이용약관", href: "#terms" },
  { label: "개인정보처리방침", href: "/privacy-policy", strong: true },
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

        <div className="flex flex-col gap-2 border-t border-[#E5E1D6] pt-5 text-[12px] text-[#71766F] md:flex-row md:items-center md:justify-between">
          <p>Copyright © 한결서원. All rights reserved.</p>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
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
