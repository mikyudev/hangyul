import { useEffect, useRef, useState } from "react";

const landingScenes = [
  "Hero",
  "선 따라 설명 1",
  "설명 2",
  "설명 3",
  "마지막 연결 장면",
];

export function Hero() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const updateProgress = () => {
      const section = sectionRef.current;
      if (!section) return;

      const rect = section.getBoundingClientRect();
      const scrollableDistance = rect.height - window.innerHeight;
      const nextProgress = scrollableDistance > 0 ? -rect.top / scrollableDistance : 0;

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

  const translateX = `-${progress * (landingScenes.length - 1) * 100}vw`;

  return (
    <section
      ref={sectionRef}
      id="top"
      aria-label="랜딩 페이지 장면"
      className="relative bg-white text-black"
      style={{ height: `calc(var(--app-vh) * ${landingScenes.length})` }}
    >
      <div className="sticky top-0 h-[var(--app-vh)] overflow-hidden bg-white">
        <div
          className="flex h-full will-change-transform"
          style={{
            width: `${landingScenes.length * 100}vw`,
            transform: `translate3d(${translateX}, 0, 0)`,
          }}
        >
          {landingScenes.map((scene) => (
            <section
              key={scene}
              className="relative h-[var(--app-vh)] w-screen shrink-0 bg-white"
              aria-label={scene}
            >
              <p
                className="absolute left-1/2 top-[42%] -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-[32px] leading-none sm:text-[44px]"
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
