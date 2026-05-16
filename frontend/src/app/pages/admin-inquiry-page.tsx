import { ArrowUpRight } from "lucide-react";
import { AdminFooter } from "../components/admin-dashboard/admin-footer";
import { AdminSidebar } from "../components/admin-dashboard/admin-sidebar";
import kakaoCircle from "../../assets/kakao/kakao-circle.svg";
import kakaoWordmark from "../../assets/kakao/kakao-wordmark.svg";

export function AdminInquiryPage() {
  return (
    <div className="bg-white text-[#172033]">
      <div className="flex items-start">
        <AdminSidebar />
        <main className="admin-dashboard-enter min-w-0 flex-1">
          <section className="flex min-h-[var(--app-vh)] items-center justify-center px-5 py-12 sm:px-8">
            <div className="flex w-full max-w-[520px] flex-col items-center text-center min-[1800px]:max-w-[620px]">
              <img
                src={kakaoCircle}
                alt=""
                aria-hidden
                className="h-20 w-20 drop-shadow-[0_18px_44px_rgba(254,229,0,0.45)]"
              />
              <h1 className="mt-6 text-[28px] leading-tight text-[#172033]" style={{ fontWeight: 800 }}>
                1:1 카카오톡 상담
              </h1>
              <p className="mt-3 text-[14.5px] leading-relaxed text-[#4E5866]">
                계정·기능·운영에 대해 궁금한 점이 있다면
                <br />
                한결 운영팀이 카카오톡으로 직접 응대해 드립니다.
              </p>
              <a
                href="http://pf.kakao.com/_xjWNjX/chat"
                target="_blank"
                rel="noreferrer"
                className="group mt-8 inline-flex w-full max-w-[360px] items-center gap-3 rounded-[18px] border border-[#F2D86B] bg-[#FEE500] px-5 py-4 text-left shadow-[0_18px_44px_-30px_rgba(52,43,18,0.55)] transition hover:-translate-y-0.5 hover:bg-[#FFD600] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#263247] min-[1800px]:max-w-[420px]"
              >
                <img src={kakaoCircle} alt="" aria-hidden className="h-12 w-12 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[12.5px] text-[#7A6418]" style={{ fontWeight: 720 }}>
                    한결 운영팀과 연결됩니다
                  </span>
                  <span className="mt-0.5 flex items-center gap-1.5 text-[16px] text-[#3C1E1E]" style={{ fontWeight: 820 }}>
                    상담하러 가기
                    <img
                      src={kakaoWordmark}
                      alt="kakaotalk"
                      className="h-3.5 w-auto"
                      style={{
                        filter:
                          "brightness(0) saturate(100%) invert(13%) sepia(25%) saturate(1394%) hue-rotate(318deg) brightness(88%) contrast(91%)",
                      }}
                    />
                    <ArrowUpRight className="h-4 w-4 text-[#3C1E1E] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </span>
              </a>
              <p className="mt-6 text-[12.5px] leading-relaxed text-[#7A8898]">
                평일 10:00 ~ 18:00 (점심 12:00 ~ 13:00) 운영
                <br />
                주말·공휴일에는 다음 영업일에 순차적으로 답변드립니다.
              </p>
            </div>
          </section>
          <AdminFooter />
        </main>
      </div>
    </div>
  );
}
