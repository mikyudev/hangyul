import { useEffect, useRef, useState, type RefObject } from "react";
import heroCharacterLogo from "../../assets/landing/hero-character-logo.png";

const HERO_VIEWBOX = "0 0 1920 1080";
const SCENE_COUNT = 5;
const LINE_REVEAL_SCROLL_UNITS = 1;
const MOVE_SCROLL_UNITS = SCENE_COUNT - 1;
const TOTAL_SCROLL_UNITS = LINE_REVEAL_SCROLL_UNITS + MOVE_SCROLL_UNITS;
const SECTION_HEIGHT_UNITS = TOTAL_SCROLL_UNITS + 1;
const LINE_INITIAL_DASH = 4000;
const FOLLOWING_SCENES = ["선 따라 설명 1", "설명 2", "설명 3", "마지막 연결 장면"];
const LINE_PATH_D =
  "M386.58,953.98 C407.82,958.28 461.43,969.13 493.80,975.69 C512.26,979.34 548.58,986.34 566.44,989.70 C583.69,992.78 617.71,998.64 634.48,1001.43 C651.43,1003.98 684.79,1008.77 701.19,1011.01 C732.89,1014.86 793.86,1020.91 824.21,1023.70 C854.67,1026.01 916.27,1030.04 947.40,1031.78 C978.83,1032.99 1042.06,1034.83 1073.86,1035.46 C1105.96,1035.63 1168.64,1034.53 1200.24,1033.75 C1232.65,1032.43 1296.93,1029.26 1328.80,1027.42 C1360.05,1025.20 1423.39,1019.24 1455.00,1016.03 C1470.70,1014.20 1502.07,1010.40 1517.74,1008.41 C1533.41,1006.27 1564.78,1001.81 1580.46,999.50 C1596.12,997.03 1627.22,991.90 1642.66,989.25 C1673.81,983.47 1736.30,971.25 1767.63,964.83 C1783.11,961.38 1813.92,954.32 1829.26,950.72 C1845.53,946.65 1879.76,937.79 1897.73,933.01 C1933.34,922.74 1996.76,904.14 2024.57,895.79 C2029.49,894.32 2038.53,891.61 2042.64,890.38";
const LINE_ERASER_PATH_D =
  "M388.63,951.48 C388.63,951.48 388.76,953.68 388.76,953.68 C388.76,953.68 388.89,954.72 388.89,954.72 C388.89,954.72 387.59,952.00 387.59,952.00 C387.59,952.00 386.94,957.18 386.94,957.18 C386.94,957.18 386.68,953.30 386.68,953.30 C386.68,953.30 386.94,957.96 386.94,957.96 C386.94,957.96 386.94,952.65 386.94,952.65 C386.94,952.65 387.07,957.18 387.07,957.18 C387.07,957.18 386.94,950.57 386.94,950.57 C386.94,950.57 387.40,955.76 387.40,955.76 C387.40,955.76 387.72,953.04 387.72,953.04 C387.72,953.04 389.08,957.25 389.08,957.25 C389.08,957.25 388.95,954.66 388.95,954.66 C388.95,954.66 388.89,957.96 388.89,957.96 C388.89,957.96 387.78,955.04 387.78,955.04 C387.78,955.04 385.52,961.98 385.52,961.98 C385.52,961.98 383.83,955.76 383.83,955.76 C383.83,955.76 384.09,954.07 384.09,954.07 C384.09,954.07 384.61,956.41 384.61,956.41 C384.61,956.41 384.74,956.73 384.74,956.73";

export function Hero() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const linePathRef = useRef<SVGPathElement | null>(null);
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
      const clampedProgress = Math.min(1, Math.max(0, nextProgress));
      const scrollUnits = clampedProgress * TOTAL_SCROLL_UNITS;
      const lineProgress = Math.min(1, scrollUnits / LINE_REVEAL_SCROLL_UNITS);
      const moveProgress = Math.min(
        1,
        Math.max(0, (scrollUnits - LINE_REVEAL_SCROLL_UNITS) / MOVE_SCROLL_UNITS),
      );

      setSceneWidthPx(window.innerWidth / appZoom);
      setProgress(moveProgress);

      const path = linePathRef.current;
      if (path) {
        const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const length = path.getTotalLength();

        path.style.transition = "none";
        path.style.strokeDasharray = `${length}`;
        path.style.strokeDashoffset = prefersReducedMotion ? "0" : `${length * (1 - lineProgress)}`;
      }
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

  return (
    <section
      ref={sectionRef}
      id="top"
      aria-label="한결 랜딩 페이지 장면"
      className="relative bg-white text-black"
      style={{
        width: resolvedSceneWidth,
        height: `calc(var(--app-vh) * ${SECTION_HEIGHT_UNITS})`,
      }}
    >
      <div className="sticky top-0 h-[var(--app-vh)] overflow-hidden bg-white" style={{ width: resolvedSceneWidth }}>
        <div
          className="flex h-full will-change-transform"
          style={{
            width: sceneWidthPx > 0 ? `${SCENE_COUNT * sceneWidthPx}px` : "max-content",
            transform: `translate3d(${translateX}, 0, 0)`,
          }}
        >
          <section
            className="flex h-full shrink-0 items-center justify-center overflow-hidden bg-white"
            style={{ width: resolvedSceneWidth }}
            aria-label="Hero"
          >
            <HeroArtboard
              onReplayLine={() => {
                sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              linePathRef={linePathRef}
            />
          </section>

          {FOLLOWING_SCENES.map((scene) => (
            <section
              key={scene}
              className="relative h-full shrink-0 bg-white"
              style={{ width: resolvedSceneWidth }}
              aria-label={scene}
            >
              <SceneCenterLine />
              <p
                className="absolute left-1/2 top-[42%] z-[2] -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-[32px] leading-none sm:text-[44px]"
                style={{ fontWeight: 700 }}
              >
                {scene}
              </p>
            </section>
          ))}
        </div>
      </div>
    </section>
  );
}

function SceneCenterLine() {
  return (
    <svg
      className="absolute inset-0 z-[1] h-full w-full overflow-visible"
      viewBox={HERO_VIEWBOX}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
    >
      <path
        d={LINE_PATH_D}
        fill="none"
        stroke="black"
        strokeWidth="6.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        transform="translate(0 -430)"
      />
      <path
        d={LINE_ERASER_PATH_D}
        fill="none"
        stroke="white"
        strokeWidth="6.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        transform="translate(0 -430)"
        pointerEvents="none"
      />
    </svg>
  );
}

function HeroArtboard({
  onReplayLine,
  linePathRef,
}: {
  onReplayLine: () => void;
  linePathRef: RefObject<SVGPathElement | null>;
}) {
  return (
    <div
      className="relative overflow-hidden"
      style={{
        aspectRatio: "16 / 9",
        width: "min(calc(100vw / var(--app-zoom)), calc(var(--app-vh) * 16 / 9))",
      }}
    >
      <img
        className="absolute inset-0 z-[2] h-full w-full select-none object-contain motion-safe:animate-[hero-character-in_720ms_cubic-bezier(0.18,0.9,0.2,1.12)_120ms_both]"
        src={heroCharacterLogo}
        alt="한결 로고와 동물 친구들 캐릭터"
        draggable={false}
      />

      <svg
        className="absolute inset-0 z-[3] h-full w-full overflow-visible"
        viewBox={HERO_VIEWBOX}
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
      >
        <path
          ref={linePathRef}
          d={LINE_PATH_D}
          fill="none"
          stroke="black"
          strokeWidth="6.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{
            strokeDasharray: LINE_INITIAL_DASH,
            strokeDashoffset: LINE_INITIAL_DASH,
          }}
        />
        <path
          d={LINE_ERASER_PATH_D}
          fill="none"
          stroke="white"
          strokeWidth="6.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          pointerEvents="none"
        />
      </svg>

      <button
        type="button"
        onClick={onReplayLine}
        className="absolute right-8 top-8 z-[4] rounded-full border border-[#1f2a24]/10 bg-white/82 px-4 py-2 text-[13px] text-[#1f2a24] shadow-[0_14px_32px_-24px_rgba(31,42,36,0.45)] backdrop-blur transition hover:bg-white"
        style={{ fontWeight: 760 }}
      >
        다시 보기
      </button>
    </div>
  );
}
