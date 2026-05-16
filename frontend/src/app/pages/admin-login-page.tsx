import { useEffect, useState } from "react";
import { ArrowUpRight, ChevronLeft } from "lucide-react";
import { LoginCard } from "../components/admin-login/login-card";
import { getCurrentUserOrNull, login, type LoginCredentials } from "../lib/auth-api";
import { getPostLoginDestination } from "../lib/setup-state";
import kakaoCircle from "../../assets/kakao/kakao-circle.svg";
import kakaoWordmark from "../../assets/kakao/kakao-wordmark.svg";

export function AdminLoginPage() {
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getCurrentUserOrNull().then((user) => {
      if (cancelled) return;
      if (user?.userType === "FACILITY") {
        window.location.href = getPostLoginDestination();
      } else {
        setAuthChecked(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleLogin = async (credentials: LoginCredentials) => {
    await login(credentials);
    window.location.href = getPostLoginDestination();
  };

  const handleBack = () => {
    if (window.history.length > 1) {
      window.history.back();
      return;
    }
    window.location.href = "/";
  };

  if (!authChecked) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-white text-[#5D6B7B]">
        관리자 로그인 화면을 불러오는 중입니다.
      </div>
    );
  }

  return (
    <div className="min-h-svh bg-white text-[#172033]">
      <button
        type="button"
        onClick={handleBack}
        className="fixed left-5 top-5 z-20 inline-flex h-11 items-center gap-2 rounded-[10px] border border-[#D8DEE8] bg-white px-4 text-[14px] text-[#263247] shadow-[0_14px_34px_-28px_rgba(20,35,58,0.45)] transition hover:border-[#BFDCC8] hover:bg-[#F8FAFC] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#72BF86]"
        style={{ fontWeight: 780 }}
      >
        <ChevronLeft className="h-4 w-4" />
        뒤로가기
      </button>
      <main className="admin-login-enter flex min-h-svh items-center justify-center px-5 py-8 sm:px-8">
        <section className="flex w-full max-w-[430px] flex-col items-center text-center">
          <div className="mb-7">
            <h1 className="text-[34px] leading-tight text-[#172033]" style={{ fontWeight: 820 }}>
              한결
            </h1>
            <p className="mt-3 text-[17px] leading-relaxed text-[#4E5866]" style={{ fontWeight: 650 }}>
              한결서비스 관리자 로그인 입니다.
            </p>
          </div>

          <div className="w-full">
            <LoginCard onLogin={handleLogin} />
            <div className="mt-5 flex justify-center">
              <a
                href="http://pf.kakao.com/_xjWNjX/chat"
                target="_blank"
                rel="noreferrer"
                className="group inline-flex w-full max-w-[340px] items-center gap-3 rounded-[18px] border border-[#F2D86B] bg-[#FEE500] px-4 py-3 text-left shadow-[0_18px_44px_-30px_rgba(52,43,18,0.55)] transition hover:-translate-y-0.5 hover:bg-[#FFD600] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#263247]"
              >
                <img src={kakaoCircle} alt="" aria-hidden className="h-11 w-11 shrink-0" />
                <span className="min-w-0">
                  <span className="block text-[13px] text-[#7A6418]" style={{ fontWeight: 720 }}>
                    로그인 도움이 필요하세요?
                  </span>
                  <span className="mt-0.5 flex items-center gap-1.5 text-[15px] text-[#3C1E1E]" style={{ fontWeight: 820 }}>
                    <img
                      src={kakaoWordmark}
                      alt="kakaotalk"
                      className="h-3.5 w-auto"
                      style={{
                        filter:
                          "brightness(0) saturate(100%) invert(13%) sepia(25%) saturate(1394%) hue-rotate(318deg) brightness(88%) contrast(91%)",
                      }}
                    />
                    고객상담
                    <ArrowUpRight className="h-4 w-4 text-[#3C1E1E] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </span>
              </a>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
