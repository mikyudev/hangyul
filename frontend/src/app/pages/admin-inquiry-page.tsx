import { useMemo, useState, type FormEvent } from "react";
import { CheckCircle2, MessageSquareText, Send } from "lucide-react";
import { DashboardHeader } from "../components/admin-dashboard/dashboard-header";
import {
  initialInquiries,
  inquiryCategories,
  inquiryStatusStyles,
  type Inquiry,
  type InquiryCategory,
} from "../lib/inquiries";

const labelClass = "text-[12px] text-[#6E7786]";
const inputClass =
  "h-10 w-full border border-[#D8DEE8] bg-white px-3 text-[14px] text-[#172033] outline-none transition focus:border-[#263247] focus:ring-2 focus:ring-[#263247]/15";
const cardClass =
  "border border-[#D8DEE8] bg-white shadow-[0_14px_34px_-32px_rgba(20,35,58,0.45)]";

type FormState = {
  category: InquiryCategory;
  title: string;
  body: string;
};

function todayString() {
  const now = new Date();
  return `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, "0")}.${String(now.getDate()).padStart(2, "0")}`;
}

function emptyForm(): FormState {
  return { category: inquiryCategories[0], title: "", body: "" };
}

export function AdminInquiryPage() {
  const [inquiries, setInquiries] = useState<Inquiry[]>(initialInquiries);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [showSuccess, setShowSuccess] = useState(false);

  const sortedInquiries = useMemo(
    () => [...inquiries].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [inquiries],
  );

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setShowSuccess(false);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.title.trim() || !form.body.trim()) return;

    const next: Inquiry = {
      id: `q-local-${Date.now()}`,
      category: form.category,
      title: form.title.trim(),
      body: form.body.trim(),
      createdAt: todayString(),
      status: "접수됨",
    };

    setInquiries((current) => [next, ...current]);
    setForm(emptyForm());
    setShowSuccess(true);
  }

  return (
    <div className="min-h-screen bg-[#F6F6F2] text-[#172033]">
      <DashboardHeader />

      <main className="admin-dashboard-enter">
        <div className="mx-auto max-w-[1320px] px-5 py-7 sm:px-8 lg:py-9">
          <section className={`${cardClass} px-5 py-4`}>
            <p className="text-[12px] uppercase text-[#6E7786]">Support</p>
            <h1 className="mt-1 text-[28px] text-[#172033]" style={{ fontWeight: 780 }}>
              문의하기
            </h1>
            <p className="mt-1 text-[13px] text-[#677180]">
              계정·발송·기능 등 한결 운영팀에 직접 문의를 남기실 수 있습니다. 영업일 기준 1~2일 이내에 답변드립니다.
            </p>
          </section>

          <section className={`${cardClass} mt-5`}>
            <header className="flex items-start gap-3 border-b border-[#E1E6ED] px-5 py-4">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EEF6FF] text-[#256FC1]">
                <MessageSquareText className="h-[18px] w-[18px]" />
              </span>
              <div>
                <p className="text-[11px] uppercase text-[#6E7786]">New Inquiry</p>
                <h2 className="text-[16px] text-[#14233A]" style={{ fontWeight: 760 }}>
                  새 문의 작성
                </h2>
              </div>
            </header>

            <form onSubmit={handleSubmit} className="px-5 py-5">
              <div className="grid gap-4 sm:grid-cols-[200px_1fr]">
                <label className="flex flex-col gap-1.5">
                  <span className={labelClass}>분류</span>
                  <select
                    value={form.category}
                    onChange={(event) => update("category", event.target.value as InquiryCategory)}
                    className={`${inputClass} appearance-none pr-8`}
                  >
                    {inquiryCategories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className={labelClass}>제목</span>
                  <input
                    className={inputClass}
                    value={form.title}
                    onChange={(event) => update("title", event.target.value)}
                    placeholder="예: 발송 시각을 요일별로 다르게 설정하고 싶습니다."
                    maxLength={120}
                    required
                  />
                </label>
              </div>

              <label className="mt-4 flex flex-col gap-1.5">
                <span className={labelClass}>내용</span>
                <textarea
                  className="min-h-[160px] w-full resize-y border border-[#D8DEE8] bg-white p-3 text-[14px] leading-relaxed text-[#172033] outline-none transition focus:border-[#263247] focus:ring-2 focus:ring-[#263247]/15"
                  value={form.body}
                  onChange={(event) => update("body", event.target.value)}
                  placeholder="상황과 원하시는 결과를 가능한 한 구체적으로 적어 주세요. 어르신 식별 정보(이름·생년월일 등)는 적지 마세요."
                  maxLength={2000}
                  required
                />
                <span className="text-[11.5px] text-[#7A8898]">
                  민감정보(주민번호, 카드번호, 비밀번호 등)는 본문에 적지 마세요.
                </span>
              </label>

              <div className="mt-5 flex items-center justify-between gap-3">
                <div aria-live="polite" className="min-h-[20px] text-[12.5px]">
                  {showSuccess ? (
                    <span className="inline-flex items-center gap-1.5 text-[#3F7251]" style={{ fontWeight: 700 }}>
                      <CheckCircle2 className="h-4 w-4" />
                      문의가 접수되었습니다. 답변은 알림과 이 페이지에서 확인하실 수 있습니다.
                    </span>
                  ) : null}
                </div>
                <button
                  type="submit"
                  disabled={!form.title.trim() || !form.body.trim()}
                  className="inline-flex h-10 items-center gap-1.5 border border-[#263247] bg-[#263247] px-5 text-[13px] text-white transition hover:bg-[#1c2b46] disabled:cursor-not-allowed disabled:border-[#AEB8C8] disabled:bg-[#AEB8C8]"
                  style={{ fontWeight: 760 }}
                >
                  <Send className="h-4 w-4" />
                  문의 보내기
                </button>
              </div>
            </form>
          </section>

          <section className={`${cardClass} mt-5`}>
            <header className="flex items-center justify-between border-b border-[#E1E6ED] px-5 py-4">
              <div>
                <p className="text-[11px] uppercase text-[#6E7786]">My Inquiries</p>
                <h2 className="text-[16px] text-[#14233A]" style={{ fontWeight: 760 }}>
                  내 문의 내역
                </h2>
              </div>
              <span className="text-[12px] text-[#7A8898] tabular-nums">{sortedInquiries.length}건</span>
            </header>

            {sortedInquiries.length === 0 ? (
              <div className="flex min-h-[180px] items-center justify-center text-[13px] text-[#9AA3AE]">
                아직 보낸 문의가 없습니다.
              </div>
            ) : (
              <ul>
                {sortedInquiries.map((inquiry) => (
                  <li key={inquiry.id} className="border-b border-[#EEF1F5] last:border-b-0">
                    <article className="px-5 py-4 sm:px-6 sm:py-5">
                      <header className="flex flex-wrap items-center gap-2 text-[12px] text-[#7A8898]">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 text-[11px] ${inquiryStatusStyles[inquiry.status]}`}
                          style={{ fontWeight: 720 }}
                        >
                          {inquiry.status}
                        </span>
                        <span aria-hidden className="text-[#C8CFD8]">·</span>
                        <span>{inquiry.category}</span>
                        <span aria-hidden className="text-[#C8CFD8]">·</span>
                        <span className="tabular-nums">{inquiry.createdAt}</span>
                      </header>
                      <h3 className="mt-2 text-[15px] text-[#14233A]" style={{ fontWeight: 720 }}>
                        {inquiry.title}
                      </h3>
                      <p className="mt-1.5 whitespace-pre-line text-[13.5px] leading-relaxed text-[#4E6074]">
                        {inquiry.body}
                      </p>
                      {inquiry.response ? (
                        <div className="mt-3 border-l-2 border-[#3F7251] bg-[#F4F8F5] px-4 py-3">
                          <p className="text-[11.5px] text-[#3F7251]" style={{ fontWeight: 760 }}>
                            한결 운영팀 · {inquiry.response.answeredAt}
                          </p>
                          <p className="mt-1 whitespace-pre-line text-[13px] leading-relaxed text-[#3B5040]">
                            {inquiry.response.body}
                          </p>
                        </div>
                      ) : null}
                    </article>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </main>

      <footer className="border-t border-[#D8DEE8] bg-white">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-2 px-5 py-6 text-[13px] text-[#687383] sm:px-8 md:flex-row md:items-center md:justify-between">
          <span>© 2026 한결 관리자 포털.</span>
          <span>운영 지원: pyokyungbo@gmail.com</span>
        </div>
      </footer>
    </div>
  );
}
