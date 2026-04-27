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
    <section className="rounded-[32px] border border-[#DCE6F2] bg-white p-6 shadow-[0_24px_80px_-52px_rgba(28,64,108,0.42)] sm:p-8 lg:p-10">
      <div className="flex items-start justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-[#EEF6FF] px-3 py-1 text-[13px] text-[#2467B2]">
            <ShieldCheck className="h-4 w-4" />
            인증된 시설 관리자 전용
          </div>
          <h1 className="mt-5 text-[34px] tracking-[-0.045em] text-[#14233A]" style={{ fontWeight: 720 }}>
            관리자 로그인
          </h1>
          <p className="mt-3 max-w-md text-[15px] leading-relaxed text-[#5D6B7B]">
            시설 직원은 로그인 후 입소자와 보호자 소통 업무, 기록 업로드,
            발송 관리를 이용할 수 있습니다.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        <div>
          <label htmlFor="admin-id" className="block text-[14px] text-[#253B55]" style={{ fontWeight: 650 }}>
            아이디 또는 이메일
          </label>
          <div className="mt-2 flex items-center rounded-2xl border border-[#D8E3EF] bg-[#FBFDFF] px-4 transition focus-within:border-[#2F7FD3] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#2F7FD3]/10">
            <Mail className="h-5 w-5 text-[#8CA0B3]" />
            <input
              id="admin-id"
              name="admin-id"
              type="text"
              autoComplete="username"
              placeholder="예: admin@hangyeol.kr"
              className="h-14 min-w-0 flex-1 bg-transparent px-3 text-[16px] text-[#14233A] outline-none placeholder:text-[#9AA9B6]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="admin-password" className="block text-[14px] text-[#253B55]" style={{ fontWeight: 650 }}>
            비밀번호
          </label>
          <div className="mt-2 flex items-center rounded-2xl border border-[#D8E3EF] bg-[#FBFDFF] px-4 transition focus-within:border-[#2F7FD3] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#2F7FD3]/10">
            <LockKeyhole className="h-5 w-5 text-[#8CA0B3]" />
            <input
              id="admin-password"
              name="admin-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="비밀번호를 입력해 주세요"
              className="h-14 min-w-0 flex-1 bg-transparent px-3 text-[16px] text-[#14233A] outline-none placeholder:text-[#9AA9B6]"
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="rounded-full p-2 text-[#6B7785] transition hover:bg-[#EDF4FA] hover:text-[#2467B2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F7FD3]"
              aria-label={showPassword ? "비밀번호 숨기기" : "비밀번호 보기"}
            >
              {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-[14px] text-[#4E6074]">
            <input
              type="checkbox"
              checked={rememberId}
              onChange={(event) => setRememberId(event.target.checked)}
              className="h-4 w-4 rounded border-[#B8C8D8] text-[#2F7FD3] focus:ring-[#2F7FD3]"
            />
            아이디 저장
          </label>
          <div className="flex items-center gap-2 text-[14px]">
            <button type="button" className="text-[14px] text-[#2467B2] hover:underline">
              회원가입
            </button>
            <span className="text-[#C3CED8]">|</span>
            <button type="button" className="text-[14px] text-[#2467B2] hover:underline">
              비밀번호 찾기
            </button>
          </div>
        </div>

        <button
          type="submit"
          className="h-14 w-full rounded-2xl bg-[#256FC1] text-[17px] text-white shadow-[0_18px_36px_-24px_rgba(37,111,193,0.9)] transition hover:bg-[#1F62AD] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F7FD3]"
          style={{ fontWeight: 720 }}
        >
          로그인
        </button>

        <p className="rounded-2xl bg-[#F5F9FD] px-4 py-3 text-center text-[13px] leading-relaxed text-[#6B7785]">
          안전한 관리자 접속 환경을 위해 로그인 후 이용해 주세요.
        </p>
      </form>
    </section>
  );
}
