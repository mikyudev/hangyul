import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import {
  ArrowDown,
  Bell,
  CheckCircle2,
  FileCheck2,
  MessageCircleHeart,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import logoColor from "../../assets/landing/hangyeol-logo-color.png";
import logoLine from "../../assets/landing/hangyeol-logo-line.svg";
import charactersColor from "../../assets/landing/characters-group-color.png";
import charactersDetail from "../../assets/landing/characters-group-detail.svg";
import charactersLine from "../../assets/landing/characters-group-line.svg";

const LOGO_BOUNDS = { sourceWidth: 3000, sourceHeight: 1800, x: 430, y: 296, width: 2199, height: 1247 };
const CHARACTER_BOUNDS = { sourceWidth: 3000, sourceHeight: 1800, x: 702, y: 546, width: 991, height: 667 };
const SCENE_COUNT = 5;

const navLinks = [
  { label: "서비스 소개", href: "#service", sceneIndex: 1 },
  { label: "주요 기능", href: "#features", sceneIndex: 2 },
  { label: "요금 안내", href: "#pricing", sceneIndex: 3 },
  { label: "고객 후기", href: "#reviews", sceneIndex: 4 },
];

const serviceSteps = [
  {
    icon: FileCheck2,
    title: "기록을 모아요",
    text: "요양원에서 매일 남기는 식사, 활동, 건강 기록을 한곳에 정리합니다.",
  },
  {
    icon: Sparkles,
    title: "AI가 다듬어요",
    text: "반복 문장은 줄이고 보호자가 읽기 편한 안부 문장으로 바꿉니다.",
  },
  {
    icon: Send,
    title: "안부를 전해요",
    text: "검토가 끝난 내용은 보호자에게 따뜻한 메시지로 전달됩니다.",
  },
];

const features = [
  "엑셀·이미지 기록 업로드",
  "어르신별 내용 자동 매칭",
  "보호자 메시지 미리보기",
  "카카오 알림톡 발송 관리",
  "민감 정보 검토",
  "발송 이력 확인",
];

const reviews = [
  {
    quote: "기록을 다시 정리하는 시간이 줄어서 보호자 소통에 더 집중할 수 있어요.",
    name: "요양시설 사회복지사",
  },
  {
    quote: "짧은 안부라도 매일 받으니 부모님 하루가 훨씬 가깝게 느껴졌습니다.",
    name: "보호자",
  },
  {
    quote: "운영 기록과 메시지 발송 흐름이 한 화면에 있어 검토가 편해졌어요.",
    name: "시설 관리자",
  },
];

export function Hero() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [progress, setProgress] = useState(0);
  const [sceneWidthPx, setSceneWidthPx] = useState(0);

  useEffect(() => {
    const updateProgress = () => {
      const section = sectionRef.current;
      if (!section) return;

      const rootStyle = window.getComputedStyle(document.documentElement);
      const appZoom = Number.parseFloat(rootStyle.getPropertyValue("--app-zoom")) || 1;
      const rect = section.getBoundingClientRect();
      const scrollableDistance = rect.height - window.innerHeight;
      const nextProgress = scrollableDistance > 0 ? -rect.top / scrollableDistance : 0;

      setSceneWidthPx(window.innerWidth / appZoom);
      setProgress(Math.min(1, Math.max(0, nextProgress)));
    };

    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);

    return () => {
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
    };
  }, []);

  const sceneWidth = "calc(100vw / var(--app-zoom))";
  const resolvedSceneWidth = sceneWidthPx > 0 ? `${sceneWidthPx}px` : sceneWidth;
  const translateX = sceneWidthPx > 0 ? `${-progress * (SCENE_COUNT - 1) * sceneWidthPx}px` : "0px";

  const scrollToScene = (event: MouseEvent<HTMLAnchorElement>, sceneIndex: number) => {
    const section = sectionRef.current;
    if (!section) return;

    event.preventDefault();

    const rootStyle = window.getComputedStyle(document.documentElement);
    const appZoom = Number.parseFloat(rootStyle.getPropertyValue("--app-zoom")) || 1;
    const visualViewportHeight = window.innerHeight / appZoom;
    const scrollableDistance = Math.max(0, section.offsetHeight - visualViewportHeight);
    const targetY = section.offsetTop + scrollableDistance * (sceneIndex / (SCENE_COUNT - 1));

    window.scrollTo({ top: targetY, behavior: "smooth" });
    window.history.pushState(null, "", sceneIndex === 0 ? "#top" : navLinks[sceneIndex - 1]?.href ?? "#top");
  };

  return (
    <section
      ref={sectionRef}
      id="top"
      aria-label="한결 랜딩 페이지"
      className="relative bg-[#FFFDF8] text-[#3F2D18]"
      style={{
        width: resolvedSceneWidth,
        height: `calc(var(--app-vh) * ${SCENE_COUNT})`,
      }}
    >
      <div className="sticky top-0 h-[var(--app-vh)] overflow-hidden bg-[#FFFDF8]" style={{ width: resolvedSceneWidth }}>
        <div
          className="flex h-full will-change-transform"
          style={{
            width: sceneWidthPx > 0 ? `${SCENE_COUNT * sceneWidthPx}px` : "max-content",
            transform: `translate3d(${translateX}, 0, 0)`,
          }}
        >
          <LandingScene style={{ width: resolvedSceneWidth }}>
            <HeroStage onNavigate={scrollToScene} />
          </LandingScene>
          <LandingScene id="service" style={{ width: resolvedSceneWidth }}>
            <ServicePanel />
          </LandingScene>
          <LandingScene id="features" style={{ width: resolvedSceneWidth }}>
            <FeaturePanel />
          </LandingScene>
          <LandingScene id="pricing" style={{ width: resolvedSceneWidth }}>
            <PricingPanel />
          </LandingScene>
          <LandingScene id="reviews" style={{ width: resolvedSceneWidth }}>
            <ReviewPanel />
          </LandingScene>
        </div>
      </div>
    </section>
  );
}

function LandingScene({
  id,
  children,
  style,
}: {
  id?: string;
  children: ReactNode;
  style: CSSProperties;
}) {
  return (
    <section id={id} className="relative h-full shrink-0 overflow-hidden bg-[#FFFDF8]" style={style}>
      {children}
    </section>
  );
}

function HeroStage({
  onNavigate,
}: {
  onNavigate: (event: MouseEvent<HTMLAnchorElement>, sceneIndex: number) => void;
}) {
  return (
    <div className="relative h-full w-full overflow-hidden">
      <HeroHeader onNavigate={onNavigate} />

      <div
        className="absolute z-[4] w-[clamp(330px,25vw,470px)]"
        style={{ left: "23.2%", top: "20.4%", transform: "translate(-39px, 97px)" }}
      >
        <AnimatedAsset
          colorSrc={logoColor}
          lineSrc={logoLine}
          alt="한결"
          bounds={LOGO_BOUNDS}
          colorDelayMs={1650}
          colorDurationMs={1600}
          lineDelayMs={160}
          drawDurationMs={1250}
          pathDelayStepMs={8}
        />
      </div>

      <div
        className="absolute z-[5] w-[clamp(455px,31vw,610px)]"
        style={{ left: "3.6%", bottom: "9.4%", transform: "translateY(10px)" }}
      >
        <AnimatedAsset
          colorSrc={charactersColor}
          lineSrc={charactersLine}
          detailSrc={charactersDetail}
          alt="한결 캐릭터 친구들"
          bounds={CHARACTER_BOUNDS}
          colorDelayMs={4650}
          colorDurationMs={2200}
          lineDelayMs={260}
          detailDelayMs={3200}
          drawDurationMs={2200}
          detailDrawDurationMs={1050}
          pathDelayStepMs={2}
        />
      </div>

      <svg
        className="pointer-events-none absolute inset-0 z-[7] h-full w-full"
        viewBox="0 0 1920 920"
        preserveAspectRatio="none"
        style={{ transform: "translateY(10px)" }}
        aria-hidden="true"
      >
        <path
          className="landing-main-line-path"
          d="M514 753 C684 762 748 686 918 669 C1112 650 1152 724 1332 711 C1514 698 1642 632 1934 578"
          fill="none"
          stroke="#3F2D18"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <div className="absolute bottom-[8%] right-[8%] z-[8] flex items-center gap-6 text-[#7F776D]">
        <span className="flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-[#AFA9A1]">
          <ArrowDown className="h-6 w-6" strokeWidth={1.4} />
        </span>
        <div className="relative text-[13px] leading-6">
          <span className="block" style={{ fontWeight: 800 }}>
            스크롤을 내려
          </span>
          <span className="block">한결의 이야기를 만나보세요</span>
        </div>
      </div>
    </div>
  );
}

function HeroHeader({
  onNavigate,
}: {
  onNavigate: (event: MouseEvent<HTMLAnchorElement>, sceneIndex: number) => void;
}) {
  return (
    <header className="absolute left-[3.2%] right-[3.8%] top-[3.2%] z-20 flex items-center justify-between">
      <a
        href="#top"
        aria-label="한결 첫 화면으로 이동"
        onClick={(event) => onNavigate(event, 0)}
        className="block w-[clamp(68px,5.8vw,96px)]"
      >
        <CroppedImage src={logoColor} alt="한결" bounds={LOGO_BOUNDS} />
      </a>

      <nav aria-label="랜딩 페이지 메뉴" className="flex items-center gap-[clamp(24px,3.4vw,54px)] text-[15px] text-[#4A3824]">
        {navLinks.map((link) => (
          <a
            key={link.href}
            href={link.href}
            onClick={(event) => onNavigate(event, link.sceneIndex)}
            className="whitespace-nowrap transition-colors hover:text-[#8A6F52]"
            style={{ fontWeight: 700 }}
          >
            {link.label}
          </a>
        ))}
        <a
          href="/admin/login"
          className="ml-1 rounded-full border border-[#8E7C69] bg-white/70 px-7 py-2.5 text-[#3F2D18] transition-colors hover:bg-white"
          style={{ fontWeight: 800 }}
        >
          로그인
        </a>
        <a
          href="/admin/login"
          className="rounded-full bg-[#8D765E] px-7 py-2.5 text-white shadow-[0_12px_24px_-18px_rgba(63,45,24,0.6)] transition-transform hover:-translate-y-0.5"
          style={{ fontWeight: 900 }}
        >
          무료로 시작하기
        </a>
      </nav>
    </header>
  );
}

function CroppedImage({
  src,
  alt,
  bounds,
}: {
  src: string;
  alt: string;
  bounds: typeof LOGO_BOUNDS;
}) {
  return (
    <div className="relative w-full overflow-hidden" style={{ aspectRatio: `${bounds.width} / ${bounds.height}` }}>
      <img
        src={src}
        alt={alt}
        draggable={false}
        className="absolute max-w-none select-none"
        style={{
          width: `${(bounds.sourceWidth / bounds.width) * 100}%`,
          height: `${(bounds.sourceHeight / bounds.height) * 100}%`,
          left: `${-(bounds.x / bounds.width) * 100}%`,
          top: `${-(bounds.y / bounds.height) * 100}%`,
        }}
      />
    </div>
  );
}

function AnimatedAsset({
  colorSrc,
  lineSrc,
  detailSrc,
  alt,
  bounds,
  colorDelayMs,
  lineDelayMs,
  detailDelayMs = 0,
  drawDurationMs,
  detailDrawDurationMs = 700,
  pathDelayStepMs,
  colorDurationMs = 1600,
}: {
  colorSrc: string;
  lineSrc: string;
  detailSrc?: string;
  alt: string;
  bounds: typeof LOGO_BOUNDS;
  colorDelayMs: number;
  lineDelayMs: number;
  detailDelayMs?: number;
  drawDurationMs: number;
  detailDrawDurationMs?: number;
  pathDelayStepMs: number;
  colorDurationMs?: number;
}) {
  return (
    <div className="relative w-full" style={{ aspectRatio: `${bounds.width} / ${bounds.height}` }}>
      <AnimatedCroppedImage src={colorSrc} alt={alt} bounds={bounds} delayMs={colorDelayMs} durationMs={colorDurationMs} />
      <AnimatedCroppedSvgLayer
        src={lineSrc}
        bounds={bounds}
        delayMs={lineDelayMs}
        drawDurationMs={drawDurationMs}
        pathDelayStepMs={pathDelayStepMs}
      />
      {detailSrc ? (
        <AnimatedCroppedSvgLayer
          src={detailSrc}
          bounds={bounds}
          delayMs={detailDelayMs}
          drawDurationMs={detailDrawDurationMs}
          pathDelayStepMs={pathDelayStepMs}
        />
      ) : null}
    </div>
  );
}

function AnimatedCroppedImage({
  src,
  alt,
  bounds,
  delayMs,
  durationMs,
}: {
  src: string;
  alt: string;
  bounds: typeof LOGO_BOUNDS;
  delayMs: number;
  durationMs: number;
}) {
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ aspectRatio: `${bounds.width} / ${bounds.height}` }}>
      <img
        src={src}
        alt={alt}
        draggable={false}
        className="absolute max-w-none select-none"
        style={{
          width: `${(bounds.sourceWidth / bounds.width) * 100}%`,
          height: `${(bounds.sourceHeight / bounds.height) * 100}%`,
          left: `${-(bounds.x / bounds.width) * 100}%`,
          top: `${-(bounds.y / bounds.height) * 100}%`,
          opacity: 0,
          clipPath: "inset(0 100% 0 0)",
          animation: `landing-color-brush ${durationMs}ms cubic-bezier(0.22, 1, 0.36, 1) ${delayMs}ms forwards`,
        }}
      />
    </div>
  );
}

function AnimatedCroppedSvgLayer({
  src,
  bounds,
  delayMs,
  drawDurationMs,
  pathDelayStepMs,
}: {
  src: string;
  bounds: typeof LOGO_BOUNDS;
  delayMs: number;
  drawDurationMs: number;
  pathDelayStepMs: number;
}) {
  const layerRef = useRef<HTMLDivElement | null>(null);
  const [svgMarkup, setSvgMarkup] = useState("");

  useEffect(() => {
    let cancelled = false;

    fetch(src)
      .then((response) => response.text())
      .then((markup) => {
        if (!cancelled) {
          setSvgMarkup(markup);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSvgMarkup("");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [src]);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer || !svgMarkup) return;

    const svg = layer.querySelector("svg");
    if (!svg) return;

    svg.removeAttribute("width");
    svg.removeAttribute("height");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    svg.style.display = "block";
    svg.style.width = "100%";
    svg.style.height = "100%";
    svg.style.overflow = "visible";

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const paths = Array.from(svg.querySelectorAll<SVGGeometryElement>("path, line, polyline, polygon, circle, ellipse"));

    paths.forEach((path, index) => {
      const length = Math.max(1, path.getTotalLength());
      const stroke = path.getAttribute("stroke");

      if (stroke && stroke !== "none" && !prefersReducedMotion) {
        path.style.strokeDasharray = `${length}`;
        path.style.strokeDashoffset = `${length}`;
        path.style.animation = `landing-path-draw ${drawDurationMs}ms cubic-bezier(0.22, 1, 0.36, 1) ${
          delayMs + index * pathDelayStepMs
        }ms forwards`;
      }
    });
  }, [delayMs, drawDurationMs, pathDelayStepMs, svgMarkup]);

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      style={{ opacity: 0, animation: `landing-layer-reveal 1ms linear ${delayMs}ms forwards` }}
    >
      <div
        ref={layerRef}
        className="absolute max-w-none"
        style={{
          width: `${(bounds.sourceWidth / bounds.width) * 100}%`,
          height: `${(bounds.sourceHeight / bounds.height) * 100}%`,
          left: `${-(bounds.x / bounds.width) * 100}%`,
          top: `${-(bounds.y / bounds.height) * 100}%`,
        }}
        dangerouslySetInnerHTML={{ __html: svgMarkup }}
      />
    </div>
  );
}

function ServicePanel() {
  return (
    <div className="flex h-full items-center px-[7vw]">
      <div className="grid w-full max-w-[1260px] grid-cols-[0.8fr_1.2fr] items-center gap-16">
        <div>
          <p className="text-[14px] text-[#6F8F7D]" style={{ fontWeight: 900 }}>
            SERVICE
          </p>
          <h2 className="mt-4 text-[44px] leading-tight text-[#2F261D]" style={{ fontWeight: 900 }}>
            매일의 기록을
            <br />
            보호자가 기다리는 안부로
          </h2>
          <p className="mt-6 max-w-[520px] text-[17px] leading-8 text-[#66736C]">
            한결은 요양시설의 반복적인 기록 정리와 보호자 소통을 덜어주는 서비스입니다.
            필요한 내용만 차분하게 모아 검토하고, 따뜻한 메시지로 전달합니다.
          </p>
        </div>

        <div className="grid gap-4">
          {serviceSteps.map((step) => {
            const Icon = step.icon;
            return (
              <article key={step.title} className="flex gap-5 rounded-lg border border-[#E7E4DC] bg-white p-6">
                <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[#EEF7F1] text-[#477762]">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-[22px] text-[#2F261D]" style={{ fontWeight: 900 }}>
                    {step.title}
                  </h3>
                  <p className="mt-2 text-[15px] leading-7 text-[#69736D]">{step.text}</p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function FeaturePanel() {
  return (
    <div className="flex h-full items-center bg-[#F6FAF7] px-[7vw]">
      <div className="grid w-full max-w-[1260px] grid-cols-[0.92fr_1.08fr] items-center gap-14">
        <div>
          <p className="text-[14px] text-[#6F8F7D]" style={{ fontWeight: 900 }}>
            FEATURES
          </p>
          <h2 className="mt-4 text-[42px] leading-tight text-[#26352E]" style={{ fontWeight: 900 }}>
            기록 확인부터 발송까지
            <br />
            한 흐름으로
          </h2>
          <p className="mt-6 max-w-[520px] text-[16px] leading-8 text-[#66736C]">
            복잡한 관리 화면보다 매일 쓰기 편한 흐름을 우선했습니다. 담당자는 검토하고,
            한결은 정리와 반복 작업을 맡습니다.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {features.map((feature) => (
            <div key={feature} className="flex items-center gap-3 rounded-lg border border-[#DDE8DF] bg-white px-5 py-5">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-[#6F9B7F]" />
              <span className="text-[15px] text-[#26352E]" style={{ fontWeight: 800 }}>
                {feature}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function PricingPanel() {
  return (
    <div className="flex h-full items-center px-[7vw]">
      <div className="w-full max-w-[1200px]">
        <p className="text-[14px] text-[#8B6B3C]" style={{ fontWeight: 900 }}>
          PRICING
        </p>
        <div className="mt-4 flex items-end justify-between gap-10">
          <h2 className="text-[42px] leading-tight text-[#26352E]" style={{ fontWeight: 900 }}>
            시설 규모에 맞춰
            <br />
            가볍게 시작하세요
          </h2>
          <p className="max-w-md text-[15px] leading-7 text-[#69736D]">
            실제 도입 전에는 샘플 기록으로 메시지 흐름을 먼저 확인할 수 있습니다.
          </p>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-2">
          <article className="rounded-lg border border-[#E7E4DC] bg-[#FFFDF8] p-8">
            <div className="flex items-center justify-between">
              <h3 className="text-[24px]" style={{ fontWeight: 900 }}>
                체험 플랜
              </h3>
              <Sparkles className="h-6 w-6 text-[#8B6B3C]" />
            </div>
            <p className="mt-4 text-[15px] leading-7 text-[#69736D]">
              샘플 데이터로 업로드, 검토, 메시지 미리보기까지 테스트합니다.
            </p>
            <p className="mt-8 text-[36px] text-[#3F2D18]" style={{ fontWeight: 900 }}>
              무료
            </p>
          </article>

          <article className="rounded-lg border border-[#DDE8DF] bg-[#F6FAF7] p-8">
            <div className="flex items-center justify-between">
              <h3 className="text-[24px]" style={{ fontWeight: 900 }}>
                시설 도입
              </h3>
              <ShieldCheck className="h-6 w-6 text-[#6F9B7F]" />
            </div>
            <p className="mt-4 text-[15px] leading-7 text-[#69736D]">
              시설 인원, 발송량, 운영 방식에 맞춰 온보딩과 권한 설정을 함께 잡습니다.
            </p>
            <p className="mt-8 text-[36px] text-[#3F2D18]" style={{ fontWeight: 900 }}>
              문의
            </p>
          </article>
        </div>
      </div>
    </div>
  );
}

function ReviewPanel() {
  return (
    <div className="flex h-full items-center bg-[#FFFDF8] px-[7vw]">
      <div className="w-full max-w-[1220px]">
        <div className="flex items-end justify-between gap-10">
          <div>
            <p className="text-[14px] text-[#6F8F7D]" style={{ fontWeight: 900 }}>
              REVIEW
            </p>
            <h2 className="mt-4 text-[42px] leading-tight text-[#26352E]" style={{ fontWeight: 900 }}>
              더 자주, 더 편안하게
              <br />
              전하는 안부
            </h2>
          </div>
          <a
            href="/admin/login"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#26352E] px-6 py-3 text-[15px] text-white"
            style={{ fontWeight: 900 }}
          >
            <Bell className="h-4 w-4" />
            관리자 페이지 보기
          </a>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {reviews.map((review) => (
            <figure key={review.name} className="rounded-lg border border-[#E7E4DC] bg-white p-7">
              <MessageCircleHeart className="h-7 w-7 text-[#86A4D4]" />
              <blockquote className="mt-6 text-[17px] leading-8 text-[#35443D]">“{review.quote}”</blockquote>
              <figcaption className="mt-6 text-[14px] text-[#7C877F]" style={{ fontWeight: 800 }}>
                {review.name}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </div>
  );
}
