import { useState } from "react";
import {
  Building2,
  HandHeart,
  HeartPulse,
  Send,
  Sparkles,
  UsersRound,
} from "lucide-react";

const previewTabs = [
  { id: "facility", label: "요양시설", icon: Building2 },
  { id: "family", label: "가족 안심", icon: HandHeart },
  { id: "care", label: "케어 기록", icon: HeartPulse },
  { id: "support", label: "생활지원", icon: UsersRound },
  { id: "message", label: "알림톡", icon: Send },
];

export function Hero() {
  const [activeId, setActiveId] = useState(previewTabs[0].id);
  const activePreview =
    previewTabs.find((tab) => tab.id === activeId) ?? previewTabs[0];
  const ActiveIcon = activePreview.icon;

  return (
    <section id="top" className="relative overflow-hidden bg-[#FAFAF7]">
      <div
        data-hero-parallax
        className="pointer-events-none absolute inset-x-0 top-0 h-[640px] bg-[radial-gradient(ellipse_at_top,_rgba(226,239,229,0.76)_0%,_rgba(250,250,247,0)_62%)]"
      />
      <div className="pointer-events-none absolute left-[12%] top-56 h-48 w-48 rounded-full bg-[#E8D8B8]/35 blur-3xl" />
      <div className="pointer-events-none absolute right-[10%] top-40 h-56 w-56 rounded-full bg-[#BFD9CC]/45 blur-3xl" />

      <div className="relative mx-auto max-w-[1280px] px-5 pb-14 pt-14 sm:px-8 md:pt-20">
        <div className="mx-auto flex max-w-4xl flex-col items-center text-center">
          <span
            data-hero-reveal
            className="inline-flex items-center gap-2 rounded-full border border-[#7FA68F]/25 bg-white px-3.5 py-1.5 text-[12px] tracking-wide text-[#4F7A6A] shadow-[0_12px_40px_-26px_rgba(30,42,36,0.35)]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            요양시설을 위한 AI 소통 플랫폼
          </span>
          <h1
            data-hero-reveal
            className="mt-7 max-w-[820px] tracking-tight text-[#171D1A]"
            style={{
              fontSize: "clamp(46px, 7vw, 86px)",
              lineHeight: 1.02,
              fontWeight: 680,
              letterSpacing: "-0.06em",
            }}
          >
            요양 기록을
            <br />
            안심 소식으로 바꾸는 AI
          </h1>
          <p
            data-hero-reveal
            className="mt-7 max-w-2xl text-[18px] leading-relaxed text-[#5C6861] sm:text-[20px]"
          >
            상담·간호·생활일지를 업로드하면 AI가 정리하고, 실무자는 빠르게
            검토해 보호자에게 전달합니다.
          </p>
          <div
            data-hero-reveal
            className="mt-9 flex flex-wrap items-center justify-center gap-3"
          >
            <a
              href="#guardian"
              className="rounded-full bg-[#1E2A24] px-6 py-3 text-[15px] text-white shadow-[0_16px_32px_-18px_rgba(30,42,36,0.7)] transition-transform hover:scale-[1.02]"
            >
              보호자 페이지
            </a>
            <a
              href="/admin/login"
              className="rounded-full bg-[#F1F2EF] px-6 py-3 text-[15px] text-[#4B5A52] transition-colors hover:bg-white"
            >
              관리자 페이지
            </a>
          </div>

          <div
            data-trust-tabs
            className="mt-20 flex w-full max-w-[860px] flex-wrap items-center justify-center gap-x-4 gap-y-3 sm:mt-24"
            role="tablist"
            aria-label="예시 화면 선택"
          >
            {previewTabs.map((tab) => {
              const isActive = tab.id === activeId;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-controls="hero-preview-panel"
                  onClick={() => setActiveId(tab.id)}
                  className={`group flex items-center gap-2.5 rounded-full px-4 py-2.5 transition-all duration-300 sm:px-5 ${
                    isActive
                      ? "bg-[#1E2A24] text-white shadow-[0_18px_34px_-24px_rgba(30,42,36,0.78)]"
                      : "text-[#1E2A24]/35 hover:bg-white hover:text-[#1E2A24]/70"
                  }`}
                >
                  <tab.icon className="h-5 w-5" strokeWidth={2.1} />
                  <span
                    className="text-[17px] tracking-[-0.03em]"
                    style={{ fontWeight: 680 }}
                  >
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div data-preview-shell className="relative">
        <div className="relative overflow-hidden bg-[linear-gradient(135deg,#C9E0D3_0%,#E6D7BC_38%,#BFDAD9_68%,#A9B8E7_100%)] px-5 pb-24 pt-16 sm:px-8 sm:pt-20">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_30%,rgba(255,255,255,0.48),transparent_28%),radial-gradient(circle_at_76%_14%,rgba(255,255,255,0.34),transparent_32%),linear-gradient(180deg,rgba(250,250,247,0)_0%,rgba(42,75,68,0.08)_100%)]" />
          <div className="pointer-events-none absolute left-[-10%] top-16 h-[360px] w-[520px] rounded-full bg-[#E4C9B3]/35 blur-3xl" />
          <div className="pointer-events-none absolute right-[-10%] top-6 h-[420px] w-[520px] rounded-full bg-[#7790E6]/22 blur-3xl" />
          <div
            data-depth-layer
            className="pointer-events-none absolute left-[6%] top-20 h-64 w-64 rounded-full bg-white/20 blur-3xl"
          />
          <div
            data-depth-layer
            className="pointer-events-none absolute right-[8%] top-36 h-72 w-72 rounded-full bg-[#2D5B4B]/12 blur-3xl"
          />

          <div
            id="hero-preview-panel"
            key={activePreview.id}
            data-hero-showcase
            role="tabpanel"
            className="preview-panel-motion relative z-10 mx-auto max-w-[1080px] overflow-hidden rounded-[30px] border border-white/[0.85] bg-white shadow-[0_46px_120px_-58px_rgba(30,42,36,0.65)]"
          >
            <div className="flex items-center justify-between gap-4 border-b border-black/5 px-5 py-4 sm:px-7">
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#151B20]">
                  <span className="h-3.5 w-3.5 rounded-full bg-white" />
                </span>
                <span
                  className="text-[14px] tracking-[-0.02em] text-[#1E2A24]"
                  style={{ fontWeight: 650 }}
                >
                  {activePreview.label}
                </span>
              </div>
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F6F1] text-[#607067]">
                <ActiveIcon className="h-4 w-4" />
              </div>
            </div>

            <div className="p-5 sm:p-7">
              <div className="min-h-[420px] rounded-[24px] border border-dashed border-[#7FA68F]/30 bg-[#FBFCFA]" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
