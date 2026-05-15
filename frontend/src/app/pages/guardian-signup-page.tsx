import { useEffect, useState } from "react";
import kakaoCircle from "../../assets/kakao/kakao-circle.svg";
import { getCurrentUserOrNull } from "../lib/auth-api";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/+$/, "");
const KAKAO_LOGIN_URL = `${API_BASE_URL}/api/oauth2/authorization/kakao`;
const GUARDIAN_POST_LOGIN_DESTINATION = "/guardian/portal";

export function GuardianSignupPage() {
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getCurrentUserOrNull().then((user) => {
      if (cancelled) return;
      if (user?.userType === "GUARDIAN") {
        window.location.href = GUARDIAN_POST_LOGIN_DESTINATION;
      } else {
        setAuthChecked(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleKakaoLogin = () => {
    window.location.href = KAKAO_LOGIN_URL;
  };

  if (!authChecked) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-white text-[#5D6B7B]">
        보호자 인증 화면을 불러오는 중입니다.
      </div>
    );
  }

  return (
    <div className="min-h-svh bg-white text-[#172033]">
      <main className="flex min-h-svh items-center justify-center px-5 py-10 sm:px-8">
        <section className="w-full max-w-[480px]">
          <div className="mb-6 text-center">
            <h1 className="text-[28px] leading-tight text-[#172033]" style={{ fontWeight: 820 }}>
              한결
            </h1>
          </div>

          <article className="rounded-[22px] border border-[#D8DEE8] bg-white p-6 shadow-[0_20px_48px_-34px_rgba(20,35,58,0.55)] sm:p-7">
            <header className="mb-5">
              <h2 className="text-[20px] leading-snug text-[#172033]" style={{ fontWeight: 820 }}>
                보호자 본인 확인 및 회원가입
              </h2>
              <div
                className="mt-3 space-y-1 text-[14px] leading-[1.65] text-[#4E5866]"
                style={{ fontWeight: 500 }}
              >
                <p>어르신의 개인정보 보호를 위해 보호자 본인 확인이 필요합니다.</p>
                <p>카카오 계정으로 본인 확인을 완료하면 보호자 계정이 생성되며,</p>
                <p>연결된 어르신의 돌봄기록 상세 페이지를 확인할 수 있습니다.</p>
              </div>
            </header>

            <section className="mb-4 rounded-[14px] border border-[#E6EBF2] bg-[#F8FAFC] p-4">
              <h3
                className="text-[13px] text-[#303A49]"
                style={{ fontWeight: 720 }}
              >
                카카오 계정으로부터 제공받는 정보 (필수)
              </h3>
              <ul className="mt-3 space-y-2 text-[14px] text-[#3F4A5B]" style={{ fontWeight: 550 }}>
                <li className="flex gap-2">
                  <span className="shrink-0 text-[#8CA0B3]">•</span>
                  <span>
                    <span style={{ fontWeight: 720 }}>이름</span>
                    <span className="text-[#4E5866]"> : 보호자 본인 확인 및 계정 식별</span>
                  </span>
                </li>
                <li className="flex gap-2">
                  <span className="shrink-0 text-[#8CA0B3]">•</span>
                  <span>
                    <span style={{ fontWeight: 720 }}>생일</span>
                    <span className="text-[#4E5866]"> : 보호자 본인 확인 보조</span>
                  </span>
                </li>
                <li className="flex gap-2">
                  <span className="shrink-0 text-[#8CA0B3]">•</span>
                  <span>
                    <span style={{ fontWeight: 720 }}>출생연도</span>
                    <span className="text-[#4E5866]"> : 보호자 본인 확인 보조</span>
                  </span>
                </li>
                <li className="flex gap-2">
                  <span className="shrink-0 text-[#8CA0B3]">•</span>
                  <span>
                    <span style={{ fontWeight: 720 }}>전화번호</span>
                    <span className="text-[#4E5866]"> : 시설에 등록된 보호자 정보와의 매칭 및 알림톡 발송</span>
                  </span>
                </li>
              </ul>
            </section>

            <section className="mb-4 rounded-[14px] border border-[#E6EBF2] bg-[#F8FAFC] p-4">
              <h3
                className="text-[13px] text-[#303A49]"
                style={{ fontWeight: 720 }}
              >
                카카오 계정으로부터 제공받는 정보 (선택)
              </h3>
              <p className="mt-2 text-[12px] text-[#7A8696]" style={{ fontWeight: 500 }}>
                동의하지 않아도 가입할 수 있습니다.
              </p>
              <ul className="mt-3 space-y-2 text-[14px] text-[#3F4A5B]" style={{ fontWeight: 550 }}>
                <li className="flex gap-2">
                  <span className="shrink-0 text-[#8CA0B3]">•</span>
                  <span>
                    <span style={{ fontWeight: 720 }}>닉네임</span>
                    <span className="text-[#4E5866]"> : 보호자 화면 내 표시</span>
                  </span>
                </li>
                <li className="flex gap-2">
                  <span className="shrink-0 text-[#8CA0B3]">•</span>
                  <span>
                    <span style={{ fontWeight: 720 }}>프로필 사진</span>
                    <span className="text-[#4E5866]"> : 보호자 화면 내 표시</span>
                  </span>
                </li>
                <li className="flex gap-2">
                  <span className="shrink-0 text-[#8CA0B3]">•</span>
                  <span>
                    <span style={{ fontWeight: 720 }}>카카오계정(이메일)</span>
                    <span className="text-[#4E5866]"> : 계정 식별 보조</span>
                  </span>
                </li>
              </ul>
            </section>

            <section className="mb-5 rounded-[14px] border border-[#E6EBF2] bg-[#F8FAFC] p-4">
              <h3
                className="text-[13px] text-[#303A49]"
                style={{ fontWeight: 720 }}
              >
                가입 후 이용 가능한 기능
              </h3>
              <ul className="mt-3 space-y-2 text-[14px] text-[#3F4A5B]" style={{ fontWeight: 550 }}>
                <li className="flex gap-2">
                  <span className="shrink-0 text-[#8CA0B3]">•</span>
                  <span>시설에서 발송한 알림톡 상세 내용 조회</span>
                </li>
                <li className="flex gap-2">
                  <span className="shrink-0 text-[#8CA0B3]">•</span>
                  <span>보호자 본인에게만 허용된 기록 열람</span>
                </li>
              </ul>
            </section>

            <div className="mb-5 flex justify-center text-[13px] text-[#4E5866]">
              <a
                href="/privacy-policy"
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-4 hover:text-[#263247]"
                style={{ fontWeight: 800 }}
              >
                개인정보 처리방침 보기
              </a>
            </div>

            <button
              type="button"
              onClick={handleKakaoLogin}
              className="flex w-full items-center justify-center gap-3 rounded-[18px] border border-[#F2D86B] bg-[#FEE500] px-4 py-3.5 text-[15px] text-[#3C1E1E] shadow-[0_18px_44px_-30px_rgba(52,43,18,0.55)] transition hover:-translate-y-0.5 hover:bg-[#FFD600] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#263247]"
              style={{ fontWeight: 820 }}
            >
              <img src={kakaoCircle} alt="" aria-hidden className="h-7 w-7" />
              카카오로 본인 확인하고 가입하기
            </button>
          </article>
        </section>
      </main>
    </div>
  );
}
