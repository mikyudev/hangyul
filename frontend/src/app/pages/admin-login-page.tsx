import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Building2,
  Clock3,
  ShieldCheck,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import adminLoginPhotoOne from "../../assets/admin-login/1.png";
import adminLoginPhotoTwo from "../../assets/admin-login/2.png";
import { BrandMark } from "../components/admin-login/brand-mark";
import { LoginCard } from "../components/admin-login/login-card";
import { ProcessHint } from "../components/admin-login/process-hint";
import { getPostLoginDestination } from "../lib/setup-state";

type LoginPhoto = {
  src: string;
  alt: string;
};

type TrustItem = {
  title: string;
  desc: string;
  icon: LucideIcon;
};

const loginPhotos: LoginPhoto[] = [
  {
    src: adminLoginPhotoOne,
    alt: "요양보호사가 휠체어에 앉은 어르신의 손을 잡고 대화하는 모습",
  },
  {
    src: adminLoginPhotoTwo,
    alt: "야외에서 요양보호사가 어르신과 함께 미소 짓는 모습",
  },
];

const trustItems: TrustItem[] = [
  {
    title: "보안 접속",
    desc: "허가된 관리자 계정만 시설 업무에 접근합니다.",
    icon: ShieldCheck,
  },
  {
    title: "운영 지원",
    desc: "평일 09:00-18:00 문의를 확인합니다.",
    icon: Clock3,
  },
  {
    title: "업무 흐름",
    desc: "입소자, 보호자, 발송 업무를 한곳에서 시작합니다.",
    icon: UsersRound,
  },
];

function useRotatingPhotoIndex() {
  const [activeIndex, setActiveIndex] = useState(() =>
    Math.floor(Math.random() * loginPhotos.length),
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % loginPhotos.length);
    }, 9000);

    return () => window.clearInterval(timer);
  }, []);

  return activeIndex;
}

function LoginVisualPanel({ compact = false }: { compact?: boolean }) {
  const activeIndex = useRotatingPhotoIndex();

  return (
    <aside
      aria-label="돌봄 현장 사진"
      className={
        compact
          ? "relative mt-6 h-[250px] overflow-hidden border border-[#E2D8C9] bg-[#D9CCB8] shadow-[0_18px_46px_-34px_rgba(44,36,26,0.45)] sm:h-[320px] lg:hidden"
          : "relative hidden h-screen min-h-[680px] overflow-hidden bg-[#D9CCB8] lg:block"
      }
    >
      {loginPhotos.map((photo, index) => (
        <img
          key={photo.src}
          src={photo.src}
          alt={photo.alt}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
            activeIndex === index ? "opacity-100" : "opacity-0"
          }`}
        />
      ))}
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(14,18,15,0.04)_0%,rgba(14,18,15,0.14)_52%,rgba(14,18,15,0.58)_100%)]" />
      {!compact && (
        <div className="absolute inset-y-0 left-0 w-28 bg-[linear-gradient(90deg,rgba(247,242,234,0.88)_0%,rgba(247,242,234,0)_100%)]" />
      )}
      <div
        className={
          compact
            ? "absolute bottom-4 left-4 right-4 text-white"
            : "absolute bottom-10 left-10 right-10 max-w-[560px] text-white"
        }
      >
        <p className="text-[12px] uppercase text-white/[0.78]">
          Hangyeol Care
        </p>
        <h2
          className={compact ? "mt-2 text-[24px]" : "mt-3 text-[36px]"}
          style={{ fontWeight: 780, lineHeight: 1.22 }}
        >
          현장의 온기를 그대로 담아
        </h2>
        <p
          className={
            compact
              ? "mt-2 max-w-md text-[13px] leading-relaxed text-white/[0.82]"
              : "mt-4 max-w-lg text-[16px] leading-relaxed text-white/[0.84]"
          }
        >
          어르신과 보호자, 요양사가 이어지는 순간을 더 안전하고 차분하게 관리합니다.
        </p>
        <div className="mt-5 flex gap-2" aria-hidden="true">
          {loginPhotos.map((photo, index) => (
            <span
              key={photo.src}
              className={`h-1.5 rounded-full transition-all ${
                activeIndex === index ? "w-8 bg-white" : "w-3 bg-white/[0.45]"
              }`}
            />
          ))}
        </div>
      </div>
    </aside>
  );
}

export function AdminLoginPage() {
  const handleLogin = () => {
    window.location.href = getPostLoginDestination();
  };

  return (
    <div className="min-h-screen bg-[#F7F2EA] text-[#172033] lg:grid lg:grid-cols-[minmax(430px,0.95fr)_minmax(0,1.05fr)]">
      <main className="admin-login-enter flex min-h-screen flex-col px-5 py-5 sm:px-8 lg:px-12 xl:px-16">
        <header className="flex items-center justify-between gap-4">
          <BrandMark />
          <a
            href="/"
            className="inline-flex h-10 items-center gap-2 border border-[#D9D0C3] bg-white/[0.72] px-3 text-[13px] text-[#4E5866] transition hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#263247] sm:px-4 sm:text-[14px]"
          >
            <ArrowLeft className="h-4 w-4" />
            소개로 돌아가기
          </a>
        </header>

        <LoginVisualPanel compact />

        <section className="flex flex-1 items-center py-8 lg:py-12">
          <div className="w-full max-w-[560px]">
            <div className="inline-flex items-center gap-2 border border-[#D9D0C3] bg-white/[0.72] px-3 py-1.5 text-[13px] text-[#4A5A4A]">
              <Building2 className="h-4 w-4" />
              시설 관리자 전용
            </div>
            <h1
              className="mt-5 max-w-[520px] text-[34px] text-[#172033] sm:text-[42px]"
              style={{ fontWeight: 800, lineHeight: 1.18 }}
            >
              돌봄 운영의 하루를 한결 가볍게 시작하세요
            </h1>
            <p className="mt-4 max-w-[500px] text-[15px] leading-relaxed text-[#596371] sm:text-[16px]">
              입소자 정보, 보호자 소통, 파일 업로드와 발송 관리까지 시설 운영에 필요한
              업무를 안전하게 이어갑니다.
            </p>

            <div className="mt-8">
              <LoginCard onLogin={handleLogin} />
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {trustItems.map((item) => (
                <div key={item.title} className="border border-[#DED6CA] bg-white/[0.72] p-3">
                  <item.icon className="h-5 w-5 text-[#5D745F]" />
                  <h2 className="mt-2 text-[14px] text-[#172033]" style={{ fontWeight: 760 }}>
                    {item.title}
                  </h2>
                  <p className="mt-1 text-[12px] leading-relaxed text-[#687383]">{item.desc}</p>
                </div>
              ))}
            </div>

            <div className="mt-4">
              <ProcessHint />
            </div>
          </div>
        </section>
      </main>

      <LoginVisualPanel />
    </div>
  );
}
