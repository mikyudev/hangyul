import { useEffect, useMemo, useState, type FormEvent } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { getCurrentUser, updateMyProfile, type CurrentUser } from "../../lib/auth-api";
import { ApiError } from "../../lib/api-client";

const cardClass =
  "border border-[#D8DEE8] bg-white shadow-[0_14px_34px_-32px_rgba(20,35,58,0.45)]";
const labelClass = "text-[12px] text-[#6E7786]";
const inputClass =
  "h-10 w-full border border-[#D8DEE8] bg-white px-3 text-[14px] text-[#172033] outline-none transition focus:border-[#263247] focus:ring-2 focus:ring-[#263247]/15";
const readOnlyClass =
  "h-10 w-full border border-[#E1E6ED] bg-[#F4F6F9] px-3 text-[14px] text-[#4E5866]";

export function FacilityInfoSection() {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [nicknameDraft, setNicknameDraft] = useState("");
  const [savedNickname, setSavedNickname] = useState("");
  const [saving, setSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const me = await getCurrentUser();
        if (cancelled) return;
        setUser(me);
        const initialNickname = me.nickname ?? "";
        setNicknameDraft(initialNickname);
        setSavedNickname(initialNickname);
      } catch (err) {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : "내 정보를 불러오지 못했습니다.";
        setLoadError(msg);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const dirty = useMemo(() => nicknameDraft.trim() !== savedNickname.trim(), [nicknameDraft, savedNickname]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dirty || saving) return;
    setSaving(true);
    setSaveError(null);
    setShowSuccess(false);
    try {
      const next = await updateMyProfile(nicknameDraft.trim());
      const newNickname = next.nickname ?? "";
      setUser(next);
      setSavedNickname(newNickname);
      setNicknameDraft(newNickname);
      setShowSuccess(true);
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "저장 중 오류가 발생했습니다.";
      setSaveError(msg);
    } finally {
      setSaving(false);
    }
  }

  function handleReset() {
    setNicknameDraft(savedNickname);
    setShowSuccess(false);
    setSaveError(null);
  }

  if (loading) {
    return (
      <section className={cardClass}>
        <div className="flex items-center justify-center gap-2 px-5 py-10 text-[13px] text-[#687383]">
          <Loader2 className="h-4 w-4 animate-spin" />
          내 정보를 불러오는 중입니다.
        </div>
      </section>
    );
  }

  if (loadError || !user) {
    return (
      <section className={cardClass}>
        <header className="border-b border-[#E1E6ED] px-5 py-4">
          <h2 className="text-[16px] text-[#14233A]" style={{ fontWeight: 760 }}>
            내 계정
          </h2>
        </header>
        <div className="px-5 py-5 text-[13px] text-[#B91C1C]">
          {loadError ?? "내 정보를 불러올 수 없습니다."}
        </div>
      </section>
    );
  }

  return (
    <section className={cardClass}>
      <header className="border-b border-[#E1E6ED] px-5 py-4">
        <h2 className="text-[16px] text-[#14233A]" style={{ fontWeight: 760 }}>
          내 계정
        </h2>
        <p className="mt-0.5 text-[12.5px] text-[#677180]">
          시설명·이메일은 운영팀이 관리합니다. 표시 이름(닉네임)만 직접 변경할 수 있어요.
        </p>
      </header>

      <form onSubmit={handleSubmit} className="px-5 py-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className={labelClass}>시설명</span>
            <input className={readOnlyClass} value={user.name} readOnly tabIndex={-1} />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className={labelClass}>이메일</span>
            <input className={readOnlyClass} value={user.email} readOnly tabIndex={-1} />
          </label>

          <label className="flex flex-col gap-1.5 sm:col-span-2">
            <span className={labelClass}>표시 이름 (닉네임)</span>
            <input
              className={inputClass}
              value={nicknameDraft}
              onChange={(event) => {
                setNicknameDraft(event.target.value);
                setShowSuccess(false);
                setSaveError(null);
              }}
              maxLength={50}
              placeholder="예: 한결 관리자"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className={labelClass}>로그인 방식</span>
            <input className={readOnlyClass} value={user.provider} readOnly tabIndex={-1} />
          </label>
        </div>

        <div className="mt-5 flex items-center justify-between gap-3">
          <div aria-live="polite" className="min-h-[20px] text-[12.5px]">
            {saveError ? (
              <span className="text-[#B91C1C]" style={{ fontWeight: 700 }}>
                {saveError}
              </span>
            ) : showSuccess ? (
              <span className="inline-flex items-center gap-1.5 text-[#3F7251]" style={{ fontWeight: 700 }}>
                <CheckCircle2 className="h-4 w-4" />
                닉네임이 저장되었습니다.
              </span>
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              disabled={!dirty || saving}
              className="h-10 border border-[#D8DEE8] bg-white px-4 text-[13px] text-[#4E5866] transition hover:border-[#AEB8C8] hover:bg-[#F3F6FB] disabled:cursor-not-allowed disabled:opacity-50"
              style={{ fontWeight: 700 }}
            >
              되돌리기
            </button>
            <button
              type="submit"
              disabled={!dirty || saving}
              className="inline-flex h-10 items-center gap-1.5 border border-[#263247] bg-[#263247] px-5 text-[13px] text-white transition hover:bg-[#1c2b46] disabled:cursor-not-allowed disabled:border-[#AEB8C8] disabled:bg-[#AEB8C8]"
              style={{ fontWeight: 760 }}
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {saving ? "저장 중" : "저장"}
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
