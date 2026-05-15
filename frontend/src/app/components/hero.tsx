import adminRecordScreen from "../../assets/landing/admin-record-screen.png";
import guardianDetailHealth from "../../assets/landing/guardian-detail-health.png";
import guardianDetailSummary from "../../assets/landing/guardian-detail-summary.png";
import notificationComposeScreen from "../../assets/landing/notification-compose-screen.png";
import { EvergreenLogoMark, LogoText } from "./logo-text";

const serviceCards = [
  {
    step: "01",
    tag: "운영 기록",
    title: "하루의 케어 기록을 한곳에 모아요",
    body: "입소자별 건강·간호, 식사, 활동 내용을 같은 흐름 안에서 정리해 담당자가 빠르게 확인할 수 있습니다.",
    images: [adminRecordScreen],
    imageAlt: "관리자 기록 화면",
    tone: "green",
  },
  {
    step: "02",
    tag: "문구 정리",
    title: "보호자가 읽기 쉬운 말로 바꿔요",
    body: "현장 기록의 핵심만 남기고, 보호자에게 전달하기 좋은 알림톡 문장과 상세 화면 구조로 다듬습니다.",
    images: [notificationComposeScreen],
    imageAlt: "알림톡 작성 화면",
    tone: "navy",
  },
  {
    step: "03",
    tag: "상세 보기",
    title: "사진과 상세 정보는 필요한 만큼만",
    body: "알림톡에서는 요약을 보여주고, 날짜별 상세 보기 화면에서 케어 내용과 사진 영역을 차분하게 확인합니다.",
    images: [guardianDetailSummary, guardianDetailHealth],
    imageAlt: "보호자 상세 화면",
    tone: "amber",
  },
] as const;

const toneClass = {
  green: {
    step: "text-[#2B8D67]",
    tag: "bg-[#E7F4ED] text-[#267252]",
    line: "bg-[#2B8D67]",
    border: "border-[#BFD9CB]",
  },
  navy: {
    step: "text-[#33425B]",
    tag: "bg-[#E8EDF5] text-[#33425B]",
    line: "bg-[#33425B]",
    border: "border-[#C9D2E0]",
  },
  amber: {
    step: "text-[#B7791F]",
    tag: "bg-[#FFF1DA] text-[#9B6115]",
    line: "bg-[#D99B2B]",
    border: "border-[#E5D2AA]",
  },
} as const;

function ScreenshotFrame({
  images,
  alt,
  tone,
}: {
  images: readonly string[];
  alt: string;
  tone: keyof typeof toneClass;
}) {
  const classes = toneClass[tone];
  const isStackedDetail = images.length > 1;

  return (
    <div
      className={`relative overflow-hidden rounded-[8px] border ${classes.border} bg-white p-5`}
      style={{
        boxShadow: "inset 0 0 30px rgba(31,42,33,0.10), 0 0 30px rgba(31,42,33,0.16)",
      }}
    >
      {isStackedDetail ? (
        <div className="relative min-h-[390px] sm:min-h-[430px]">
          <div
            className="absolute bottom-4 left-2 w-[78%] overflow-hidden rounded-[8px] bg-white p-2"
            style={{
              boxShadow: "inset 0 0 30px rgba(31,42,33,0.08), 0 0 30px rgba(31,42,33,0.16)",
            }}
          >
            <img
              src={images[0]}
              alt={`${alt} 요약 카드`}
              className="h-auto w-full rounded-[6px] object-contain"
            />
          </div>
          <div
            className="absolute right-1 top-0 z-10 w-[64%] overflow-hidden rounded-[8px] bg-white p-2"
            style={{
              boxShadow: "inset 0 0 30px rgba(31,42,33,0.08), 0 0 30px rgba(31,42,33,0.22)",
            }}
          >
            <img
              src={images[1]}
              alt={`${alt} 건강 상세 카드`}
              className="h-auto w-full rounded-[6px] object-contain"
            />
          </div>
        </div>
      ) : (
        <div
          className="flex h-[360px] items-center justify-center overflow-hidden rounded-[8px] bg-white p-2"
          style={{
            boxShadow: "inset 0 0 30px rgba(31,42,33,0.08), 0 0 30px rgba(31,42,33,0.14)",
          }}
        >
          <img
            src={images[0]}
            alt={alt}
            className="h-full w-full rounded-[6px] object-contain"
          />
        </div>
      )}
    </div>
  );
}

function ServiceCard({
  step,
  tag,
  title,
  body,
  images,
  imageAlt,
  tone,
  reverse,
}: {
  step: string;
  tag: string;
  title: string;
  body: string;
  images: readonly string[];
  imageAlt: string;
  tone: keyof typeof toneClass;
  reverse?: boolean;
}) {
  const classes = toneClass[tone];

  return (
    <article className="grid items-center gap-7 rounded-[8px] border border-[#E0E6DD] bg-white p-6 shadow-[0_24px_54px_-48px_rgba(28,39,50,0.35)] sm:p-8 lg:grid-cols-[0.88fr_1.12fr] lg:gap-10">
      <div className={`flex gap-5 ${reverse ? "lg:order-2" : ""}`}>
        <div className="flex shrink-0 flex-col items-center">
          <span className={`text-[18px] ${classes.step}`} style={{ fontWeight: 840 }}>
            {step}
          </span>
          <span className={`mt-3 h-full min-h-28 w-0.5 ${classes.line}`} />
        </div>
        <div className="min-w-0 pt-1">
          <span
            className={`inline-flex rounded-[8px] px-3 py-1.5 text-[13px] ${classes.tag}`}
            style={{ fontWeight: 800 }}
          >
            {tag}
          </span>
          <h3 className="mt-4 text-[30px] leading-tight text-[#24303D] sm:text-[36px]" style={{ fontWeight: 850 }}>
            {title}
          </h3>
          <p className="mt-5 max-w-[480px] text-[17px] leading-[1.8] text-[#596674]">
            {body}
          </p>
        </div>
      </div>

      <ScreenshotFrame images={images} alt={imageAlt} tone={tone} />
    </article>
  );
}

function ServiceImageFeature() {
  return (
    <div className="mx-auto max-w-[1160px]">
      <div data-section-heading className="grid gap-8 border-b border-[#DCE4DE] pb-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-end">
        <div>
          <span
            className="inline-flex rounded-[8px] border border-[#C7D5CC] bg-white px-3 py-1.5 text-[13px] text-[#5E6E63]"
            style={{ fontWeight: 820 }}
          >
            CARE REPORT FLOW
          </span>
          <h2 className="mt-5 text-[42px] leading-[1.14] text-[#24303D] sm:text-[58px]" style={{ fontWeight: 880 }}>
            기록은 가볍게,
            <br />
            <span className="text-[#2B8D67]">소식은 선명하게</span>
          </h2>
        </div>
        <p className="max-w-[520px] text-[18px] leading-[1.8] text-[#596674] lg:justify-self-end">
          현장의 돌봄 기록을 보호자가 이해하기 쉬운 화면과 메시지로 연결합니다. 실제 화면을 그대로 보여주어 서비스 흐름을 더 선명하게 전달합니다.
        </p>
      </div>

      <div className="mt-10 grid gap-5">
        {serviceCards.map((card, index) => (
          <ServiceCard key={card.title} {...card} reverse={index % 2 === 1} />
        ))}
      </div>
    </div>
  );
}

export function Hero() {
  return (
    <section
      id="top"
      className="relative overflow-hidden bg-white"
    >
      <div
        data-hero-parallax
        className="pointer-events-none absolute inset-x-0 top-0 h-[760px] bg-transparent"
      />

      <div className="relative mx-auto flex min-h-[100svh] max-w-[1280px] flex-col px-5 pb-7 pt-12 sm:px-8 sm:pb-9 sm:pt-14 lg:pt-16">
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <div className="relative mx-auto flex w-full max-w-[860px] items-center justify-center">
            <div className="pointer-events-none absolute inset-[-140px] bg-transparent" />
            <div className="relative flex flex-col items-center">
              <div className="relative">
                <EvergreenLogoMark grow className="h-[clamp(168px,24svh,238px)] w-[clamp(124px,17svh,174px)]" />
              </div>
              <span data-hero-reveal>
                <LogoText
                  className="mt-[-2px] text-[clamp(58px,8.2svh,80px)] leading-none text-black"
                  textClassName="tracking-normal"
                />
              </span>
            </div>
          </div>

          <p
            data-hero-reveal
            className="mt-8 text-[clamp(24px,3.7svh,36px)] leading-tight text-[#5B665D]"
            style={{ fontWeight: 700 }}
          >
            요양원 알림 서비스
          </p>

          <div data-hero-reveal className="mt-8 flex flex-wrap items-center justify-center gap-5">
            <a
              href="/guardian/signup"
              className="inline-flex h-[clamp(54px,6.4svh,64px)] items-center justify-center rounded-full bg-[#1F2A21] px-9 text-[clamp(19px,2.35svh,22px)] text-white shadow-[0_18px_34px_-24px_rgba(31,42,33,0.78)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#141A15] active:translate-y-0 sm:px-10"
              style={{ fontWeight: 700 }}
            >
              보호자 페이지
            </a>
            <a
              href="/admin/login"
              className="inline-flex h-[clamp(54px,6.4svh,64px)] items-center justify-center rounded-full bg-[#F2F3EF] px-9 text-[clamp(19px,2.35svh,22px)] text-[#6A7168] transition-all duration-200 hover:-translate-y-0.5 hover:bg-white hover:text-[#1F2A21] active:translate-y-0 sm:px-10"
              style={{ fontWeight: 700 }}
            >
              관리자 페이지
            </a>
          </div>
        </div>
      </div>

      <section
        id="service"
        data-preview-shell
        data-section-reveal
        className="relative bg-white px-5 py-24 sm:px-8 lg:py-[120px]"
        style={{ fontFamily: '"Wanted Sans", "Pretendard", "Noto Sans KR", sans-serif' }}
      >
        <ServiceImageFeature />
      </section>
    </section>
  );
}
