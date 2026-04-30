import { useState, type FormEvent } from "react";
import { Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";

export function LoginCard({ onLogin }: { onLogin?: () => void }) {
  const [showPassword, setShowPassword] = useState(false);
  const [rememberId, setRememberId] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onLogin?.();
  };

  return (
    <section className="rounded-[22px] border border-[#D8DEE8] bg-white p-5 shadow-[0_20px_48px_-34px_rgba(20,35,58,0.55)] sm:p-6">
      <h1 className="text-[28px] text-[#172033]" style={{ fontWeight: 780 }}>
        관리자 로그인
      </h1>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label
            htmlFor="admin-id"
            className="block text-[13px] text-[#303A49]"
            style={{ fontWeight: 700 }}
          >
            아이디
          </label>
          <div className="mt-2 flex items-center rounded-[14px] border border-[#CAD3DF] bg-white px-3 transition focus-within:border-[#263247] focus-within:ring-2 focus-within:ring-[#263247]/10">
            <Mail className="h-5 w-5 text-[#8CA0B3]" />
            <input
              id="admin-id"
              name="admin-id"
              type="text"
              autoComplete="username"
              placeholder="admin@hangyeol.kr"
              className="h-12 min-w-0 flex-1 bg-transparent px-3 text-[15px] text-[#172033] outline-none placeholder:text-[#9AA3AE]"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="admin-password"
            className="block text-[13px] text-[#303A49]"
            style={{ fontWeight: 700 }}
          >
            비밀번호
          </label>
          <div className="mt-2 flex items-center rounded-[14px] border border-[#CAD3DF] bg-white px-3 transition focus-within:border-[#263247] focus-within:ring-2 focus-within:ring-[#263247]/10">
            <LockKeyhole className="h-5 w-5 text-[#8CA0B3]" />
            <input
              id="admin-password"
              name="admin-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="비밀번호"
              className="h-12 min-w-0 flex-1 bg-transparent px-3 text-[15px] text-[#172033] outline-none placeholder:text-[#9AA3AE]"
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="rounded-[10px] p-2 text-[#687383] transition hover:bg-[#F4F6F8] hover:text-[#263247] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#263247]"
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
              className="h-4 w-4 rounded border-[#B8C2D0] text-[#263247] focus:ring-[#263247]"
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
          className="h-12 w-full rounded-[14px] bg-[#263247] text-[16px] text-white transition hover:bg-[#172033] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#263247]"
          style={{ fontWeight: 720 }}
        >
          로그인
        </button>
      </form>
    </section>
  );
}
