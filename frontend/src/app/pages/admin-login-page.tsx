import { Headphones } from "lucide-react";
import { LoginCard } from "../components/admin-login/login-card";
import { login, type LoginCredentials } from "../lib/auth-api";
import { getPostLoginDestination } from "../lib/setup-state";

export function AdminLoginPage() {
  const handleLogin = async (credentials: LoginCredentials) => {
    await login(credentials);
    window.location.href = getPostLoginDestination();
  };

  return (
    <div className="min-h-svh bg-white text-[#172033]">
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
            <a
              href="http://pf.kakao.com/_xjWNjX/chat"
              className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-[14px] border border-[#D9D0C3] bg-white/[0.74] text-[15px] text-[#263247] transition hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#263247]"
              style={{ fontWeight: 720 }}
            >
              <Headphones className="h-5 w-5 text-[#5D745F]" />
              고객상담
            </a>
          </div>
        </section>
      </main>
    </div>
  );
}
