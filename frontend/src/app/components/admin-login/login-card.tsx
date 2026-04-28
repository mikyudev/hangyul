import { useState, type FormEvent } from "react";
import { Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from "lucide-react";

export function LoginCard({ onLogin }: { onLogin?: () => void }) {
  const [showPassword, setShowPassword] = useState(false);
  const [rememberId, setRememberId] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onLogin?.();
  };

  return (
    <section className="border border-[#D8DEE8] bg-white p-5 shadow-[0_14px_34px_-32px_rgba(20,35,58,0.42)] sm:p-6">
      <div className="flex items-start justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 border border-[#D8DEE8] bg-[#FAFBFC] px-3 py-1 text-[13px] text-[#263247]">
            <ShieldCheck className="h-4 w-4" />
            인증된 시설 관리자 전용
          </div>
          <h1 className="mt-4 text-[28px] text-[#172033]" style={{ fontWeight: 780 }}>
            관리자 로그인
          </h1>
          <p className="mt-2 max-w-md text-[14px] leading-relaxed text-[#596371]">
            시설 직원은 로그인 후 입소자와 보호자 소통 업무, 기록 업로드,
            발송 관리를 이용할 수 있습니다.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label htmlFor="admin-id" className="block text-[13px] text-[#303A49]" style={{ fontWeight: 700 }}>
            아이디 또는 이메일
          </label>
          <div className="mt-2 flex items-center border border-[#CAD3DF] bg-white px-3 transition focus-within:border-[#263247] focus-within:ring-2 focus-within:ring-[#263247]/10">
            <Mail className="h-5 w-5 text-[#8CA0B3]" />
            <input
              id="admin-id"
              name="admin-id"
              type="text"
              autoComplete="username"
              placeholder="예: admin@hangyeol.kr"
              className="h-12 min-w-0 flex-1 bg-transparent px-3 text-[15px] text-[#172033] outline-none placeholder:text-[#9AA3AE]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="admin-password" className="block text-[13px] text-[#303A49]" style={{ fontWeight: 700 }}>
            비밀번호
          </label>
          <div className="mt-2 flex items-center border border-[#CAD3DF] bg-white px-3 transition focus-within:border-[#263247] focus-within:ring-2 focus-within:ring-[#263247]/10">
            <LockKeyhole className="h-5 w-5 text-[#8CA0B3]" />
            <input
              id="admin-password"
              name="admin-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="비밀번호를 입력해 주세요"
              className="h-12 min-w-0 flex-1 bg-transparent px-3 text-[15px] text-[#172033] outline-none placeholder:text-[#9AA3AE]"
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="p-2 text-[#687383] transition hover:bg-[#F4F6F8] hover:text-[#263247] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#263247]"
              aria-label={showPassword ? "비밀번호 숨기기" : "비밀번호 보기"}
            >
              {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-[14px] text-[#4E5866]">
            <input
              type="checkbox"
              checked={rememberId}
              onChange={(event) => setRememberId(event.target.checked)}
              className="h-4 w-4 border-[#B8C2D0] text-[#263247] focus:ring-[#263247]"
            />
            아이디 저장
          </label>
          <div className="flex items-center gap-2 text-[14px]">
            <button type="button" className="text-[14px] text-[#263247] hover:underline">
              회원가입
            </button>
            <span className="text-[#C3CED8]">|</span>
            <button type="button" className="text-[14px] text-[#263247] hover:underline">
              비밀번호 찾기
            </button>
          </div>
        </div>

        <button
          type="submit"
          className="h-12 w-full bg-[#263247] text-[16px] text-white transition hover:bg-[#172033] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#263247]"
          style={{ fontWeight: 720 }}
        >
          로그인
        </button>

        <p className="border border-[#D8DEE8] bg-[#FAFBFC] px-4 py-3 text-center text-[13px] leading-relaxed text-[#687383]">
          안전한 관리자 접속 환경을 위해 로그인 후 이용해 주세요.
        </p>
      </form>
    </section>
  );
}
