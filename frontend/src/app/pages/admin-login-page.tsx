import { ArrowLeft, Headphones } from "lucide-react";
import { BrandMark } from "../components/admin-login/brand-mark";
import { LoginCard } from "../components/admin-login/login-card";
import { login, type LoginCredentials } from "../lib/auth-api";
import { getPostLoginDestination } from "../lib/setup-state";

function LoginVisualPanel({ compact = false }: { compact?: boolean }) {
  return (
    <aside
      aria-label="로그인 보조 영역"
      className={
        compact
          ? "relative h-[180px] rounded-[18px] bg-white sm:h-[220px] lg:hidden"
          : "relative hidden h-svh bg-white lg:block"
      }
    />
  );
}

export function AdminLoginPage() {
  const handleLogin = async (credentials: LoginCredentials) => {
    await login(credentials);
    window.location.href = getPostLoginDestination();
  };

  return (
    <div className="min-h-svh bg-white text-[#172033] lg:grid lg:h-svh lg:grid-cols-[minmax(420px,0.94fr)_minmax(0,1.06fr)] lg:overflow-hidden">
      <main className="admin-login-enter flex min-h-svh flex-col px-5 py-5 sm:px-8 lg:px-12 xl:px-16">
        <header className="flex items-center justify-between gap-4">
          <BrandMark />
          <a
            href="/"
            className="inline-flex h-10 items-center gap-2 rounded-full border border-[#D9D0C3] bg-white/[0.72] px-3 text-[13px] text-[#4E5866] transition hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#263247] sm:px-4 sm:text-[14px]"
          >
            <ArrowLeft className="h-4 w-4" />
            돌아가기
          </a>
        </header>

        <div className="mt-5 lg:hidden">
          <LoginVisualPanel compact />
        </div>

        <section className="flex flex-1 items-center justify-center py-6 lg:py-0">
          <div className="w-full max-w-[430px]">
            <LoginCard onLogin={handleLogin} />
            <a
              href="mailto:pyokyungbo@gmail.com?subject=%ED%95%9C%EA%B2%B0%20%EA%B3%A0%EA%B0%9D%EC%83%81%EB%8B%B4%20%EB%AC%B8%EC%9D%98"
              className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-[14px] border border-[#D9D0C3] bg-white/[0.74] text-[15px] text-[#263247] transition hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#263247]"
              style={{ fontWeight: 720 }}
            >
              <Headphones className="h-5 w-5 text-[#5D745F]" />
              고객상담
            </a>
          </div>
        </section>
      </main>

      <LoginVisualPanel />
    </div>
  );
}
