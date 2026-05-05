import { type MouseEvent as ReactMouseEvent, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Edit3,
  FileText,
  HeartPulse,
  Home,
  MessageCircle,
  Phone,
  ShieldCheck,
  UserRound,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import { AdminFooter } from "../components/admin-dashboard/admin-footer";
import { AdminSidebar } from "../components/admin-dashboard/admin-sidebar";
import { initialGuardians, initialResidents } from "../components/admin-residents/mock-data";
import type { Guardian, Resident } from "../components/admin-residents/types";

type Tone = "green" | "blue" | "amber" | "rose" | "slate";

const ADMIN_NAVIGATION_EVENT = "hangyeol:admin-navigate";

const toneClass: Record<Tone, string> = {
  green: "border-[#D8E8DD] bg-[#F4FAF6] text-[#2F6B48]",
  blue: "border-[#D9E5F6] bg-[#F5F8FD] text-[#335F95]",
  amber: "border-[#F0E1BE] bg-[#FFFBF1] text-[#956816]",
  rose: "border-[#EED7DA] bg-[#FFF6F7] text-[#A34C58]",
  slate: "border-[#DCE3EC] bg-[#F8FAFC] text-[#4B5B6E]",
};

function navigateAdmin(href: string) {
  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (current !== href) {
    window.history.pushState(null, "", href);
  }

  window.dispatchEvent(new Event(ADMIN_NAVIGATION_EVENT));
  window.scrollTo({ top: 0, behavior: "auto" });
}

function handleInternalNavigation(event: ReactMouseEvent<HTMLAnchorElement>, href: string) {
  if (
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    event.button !== 0
  ) {
    return;
  }

  event.preventDefault();
  navigateAdmin(href);
}

function getEntityId() {
  const parts = window.location.pathname.split("/").filter(Boolean);
  return decodeURIComponent(parts[parts.length - 1] ?? "");
}

function getAge(birthDate: string) {
  const [year, month, day] = birthDate.split(".").map(Number);
  const today = new Date();
  let age = today.getFullYear() - year;
  const passed =
    today.getMonth() + 1 > month ||
    (today.getMonth() + 1 === month && today.getDate() >= day);

  return passed ? age : age - 1;
}

function getDaysSince(dateText: string) {
  const started = new Date(dateText.replaceAll(".", "-")).getTime();
  if (Number.isNaN(started)) return 0;
  return Math.max(0, Math.floor((Date.now() - started) / 86_400_000));
}

function formatDays(days: number) {
  if (days >= 365) return `${Math.floor(days / 365)}년 ${days % 365}일`;
  return `${days}일`;
}

function getInitials(name: string) {
  return Array.from(name).slice(0, 2).join("");
}

function statusTone(status: string): Tone {
  if (status.includes("가능") || status.includes("일반")) return "green";
  if (status.includes("필요") || status.includes("검토")) return "amber";
  if (status.includes("특이")) return "rose";
  return "slate";
}

function completionScore(resident: Resident, guardians: Guardian[]) {
  const fields = [
    resident.name,
    resident.floor,
    resident.room,
    resident.birthDate,
    resident.admissionDate,
    resident.careLevel,
    resident.status,
  ];
  const base = Math.round((fields.filter(Boolean).length / fields.length) * 72);
  const guardianBonus = Math.min(28, guardians.length * 14);
  return Math.min(100, base + guardianBonus);
}

function guardianCompletionScore(guardian: Guardian, resident?: Resident) {
  const fields = [
    guardian.name,
    guardian.relation,
    guardian.phone,
    guardian.channel,
    guardian.status,
    guardian.lastSent,
    resident?.name ?? "",
  ];
  return Math.round((fields.filter(Boolean).length / fields.length) * 100);
}

function SectionShell({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="border border-[#DCE3EC] bg-white">
      <div className="border-b border-[#E7ECF2] px-5 py-4">
        <h2 className="text-[16px] text-[#172033]" style={{ fontWeight: 820 }}>
          {title}
        </h2>
        {description ? <p className="mt-1 text-[12.5px] text-[#7A8898]">{description}</p> : null}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

function MetricTile({
  label,
  value,
  helper,
  icon: Icon,
  tone = "slate",
  progress,
}: {
  label: string;
  value: string;
  helper: string;
  icon: LucideIcon;
  tone?: Tone;
  progress?: number;
}) {
  return (
    <div className="border border-[#DCE3EC] bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[12px] text-[#7A8898]" style={{ fontWeight: 720 }}>
            {label}
          </p>
          <p className="mt-2 text-[26px] leading-none text-[#172033]" style={{ fontWeight: 840 }}>
            {value}
          </p>
        </div>
        <span className={`flex h-9 w-9 items-center justify-center border ${toneClass[tone]}`}>
          <Icon className="h-[18px] w-[18px]" />
        </span>
      </div>
      <p className="mt-3 min-h-4 truncate text-[12.5px] text-[#657386]">{helper}</p>
      {typeof progress === "number" ? (
        <div className="mt-3 h-1.5 bg-[#EEF2F6]">
          <div
            className="h-full bg-[#55749A] transition-[width] duration-500"
            style={{ width: `${Math.max(0, Math.min(100, progress))}%` }}
          />
        </div>
      ) : null}
    </div>
  );
}

function ActionLink({
  href,
  icon: Icon,
  children,
  primary = false,
}: {
  href: string;
  icon: LucideIcon;
  children: ReactNode;
  primary?: boolean;
}) {
  return (
    <a
      href={href}
      onClick={(event) => handleInternalNavigation(event, href)}
      className={`inline-flex h-10 items-center justify-center gap-2 border px-4 text-[13px] transition hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#263247] ${
        primary
          ? "border-[#263247] bg-[#263247] text-white hover:bg-[#1E283A]"
          : "border-[#D8E0EA] bg-white text-[#435064] hover:border-[#C7D5E5] hover:bg-[#F8FAFC]"
      }`}
      style={{ fontWeight: 760 }}
    >
      <Icon className="h-4 w-4" />
      {children}
    </a>
  );
}

function InfoRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="grid grid-cols-[92px_minmax(0,1fr)] items-center gap-3 border-b border-[#EEF2F6] py-3 last:border-b-0">
      <dt className="text-[12px] text-[#8794A4]" style={{ fontWeight: 720 }}>
        {label}
      </dt>
      <dd className="min-w-0 truncate text-[13.5px] text-[#253244]" style={{ fontWeight: 680 }}>
        {value}
      </dd>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex h-7 items-center border px-2.5 text-[12px] ${toneClass[statusTone(status)]}`} style={{ fontWeight: 760 }}>
      {status}
    </span>
  );
}

function ProfileHeader({
  title,
  subtitle,
  meta,
  badge,
  icon: Icon,
  actions,
}: {
  title: string;
  subtitle: string;
  meta: string;
  badge: ReactNode;
  icon: LucideIcon;
  actions: ReactNode;
}) {
  return (
    <section className="border border-[#DCE3EC] bg-white">
      <div className="grid gap-5 p-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
        <div className="flex min-w-0 items-center gap-4">
          <span className="relative flex h-20 w-20 shrink-0 items-center justify-center border border-[#CBD8E6] bg-[#F4F7FA] text-[22px] text-[#2F4056]" style={{ fontWeight: 860 }}>
            {getInitials(title)}
            <span className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center border border-white bg-[#263247] text-white">
              <Icon className="h-4 w-4" />
            </span>
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-[28px] leading-tight text-[#172033]" style={{ fontWeight: 860 }}>
                {title}
              </h1>
              {badge}
            </div>
            <p className="mt-1 text-[14px] text-[#526174]">{subtitle}</p>
            <p className="mt-2 text-[12.5px] text-[#8491A2]">{meta}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 lg:justify-end">{actions}</div>
      </div>
    </section>
  );
}

function MiniSignal({
  title,
  value,
  helper,
  tone,
}: {
  title: string;
  value: number;
  helper: string;
  tone: Tone;
}) {
  return (
    <div className={`border p-4 ${toneClass[tone]}`}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-[13px]" style={{ fontWeight: 780 }}>
          {title}
        </p>
        <span className="text-[20px] leading-none" style={{ fontWeight: 840 }}>
          {value}%
        </span>
      </div>
      <div className="mt-3 h-1.5 bg-white/70">
        <div className="h-full bg-current" style={{ width: `${value}%` }} />
      </div>
      <p className="mt-2 text-[12px] opacity-75">{helper}</p>
    </div>
  );
}

function TimelineItem({
  icon: Icon,
  title,
  text,
}: {
  icon: LucideIcon;
  title: string;
  text: string;
}) {
  return (
    <li className="flex gap-3">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center border border-[#DCE3EC] bg-[#F8FAFC] text-[#5C6D82]">
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0">
        <span className="block text-[13.5px] text-[#172033]" style={{ fontWeight: 760 }}>
          {title}
        </span>
        <span className="mt-0.5 block text-[12.5px] text-[#667386]">{text}</span>
      </span>
    </li>
  );
}

function NotFoundDetail() {
  return (
    <div className="bg-[#F6F8FB] text-[#172033]">
      <div className="flex min-h-[var(--app-vh)] items-start">
        <AdminSidebar />
        <main className="min-w-0 flex-1">
          <div className="mx-auto max-w-[920px] px-5 py-16 sm:px-8">
            <section className="border border-[#DCE3EC] bg-white px-6 py-14 text-center">
              <p className="text-[18px] text-[#172033]" style={{ fontWeight: 820 }}>
                상세 정보를 찾을 수 없습니다.
              </p>
              <p className="mt-2 text-[13px] text-[#7A8898]">검색 결과에서 다시 선택해 주세요.</p>
              <div className="mt-6">
                <ActionLink href="/admin/search" icon={ArrowLeft}>검색으로 돌아가기</ActionLink>
              </div>
            </section>
          </div>
          <AdminFooter />
        </main>
      </div>
    </div>
  );
}

function ResidentDetail({ resident }: { resident: Resident }) {
  const guardians = initialGuardians.filter((guardian) => guardian.residentId === resident.id);
  const readyGuardians = guardians.filter((guardian) => guardian.status.includes("가능")).length;
  const stayDays = getDaysSince(resident.admissionDate);
  const completion = completionScore(resident, guardians);
  const latestGuardian = guardians[0];

  return (
    <>
      <ProfileHeader
        title={resident.name}
        subtitle={`${resident.floor} ${resident.room} · ${resident.careLevel}`}
        meta={`${resident.admissionDate} 입소 · 만 ${getAge(resident.birthDate)}세`}
        badge={<StatusBadge status={resident.status} />}
        icon={UserRound}
        actions={
          <>
            <ActionLink href={`/admin/workflow?resident=${resident.id}`} icon={MessageCircle} primary>
              알림톡 발송하기
            </ActionLink>
            <ActionLink href="/admin/residents" icon={Edit3}>정보 수정</ActionLink>
          </>
        }
      />

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricTile label="정보 완성도" value={`${completion}%`} helper="기본정보와 보호자 연결 기준" icon={ShieldCheck} tone="green" progress={completion} />
        <MetricTile label="입소 기간" value={formatDays(stayDays)} helper={resident.admissionDate} icon={CalendarDays} tone="blue" progress={Math.min(100, stayDays / 12)} />
        <MetricTile label="연결 보호자" value={`${guardians.length}명`} helper={`${readyGuardians}명 수신 가능`} icon={UsersRound} tone="amber" progress={guardians.length ? (readyGuardians / guardians.length) * 100 : 0} />
        <MetricTile label="최근 발송" value={latestGuardian?.lastSent ?? "없음"} helper={latestGuardian ? `${latestGuardian.name} · ${latestGuardian.channel}` : "보호자 연결 필요"} icon={Bell} tone="slate" progress={latestGuardian ? 72 : 18} />
      </section>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(360px,0.75fr)]">
        <SectionShell title="한눈에 보는 상태" description="이후 실제 데이터가 붙으면 홈 대시보드처럼 조정하기 좋은 수치 영역입니다.">
          <div className="grid gap-3 md:grid-cols-2">
            <MiniSignal title="수신 준비율" value={guardians.length ? Math.round((readyGuardians / guardians.length) * 100) : 0} helper="보호자 수신 상태 기준" tone="green" />
            <MiniSignal title="생활기록 충실도" value={resident.status.includes("검토") ? 68 : 86} helper="최근 기록 입력 상태 예상" tone={resident.status.includes("검토") ? "amber" : "blue"} />
            <MiniSignal title="관심 필요도" value={resident.status.includes("특이") ? 74 : resident.status.includes("검토") ? 58 : 24} helper="상태값과 발송 대기 기준" tone={resident.status.includes("일반") ? "slate" : "rose"} />
            <MiniSignal title="발송 적합도" value={readyGuardians > 0 ? 92 : 36} helper="채널·수신 가능 여부 기준" tone={readyGuardians > 0 ? "green" : "amber"} />
          </div>
        </SectionShell>

        <SectionShell title="기본 정보">
          <dl>
            <InfoRow label="이름" value={resident.name} />
            <InfoRow label="생년월일" value={resident.birthDate} />
            <InfoRow label="나이" value={`만 ${getAge(resident.birthDate)}세`} />
            <InfoRow label="위치" value={`${resident.floor} ${resident.room}`} />
            <InfoRow label="입소일" value={resident.admissionDate} />
            <InfoRow label="등급" value={resident.careLevel} />
            <InfoRow label="상태" value={<StatusBadge status={resident.status} />} />
          </dl>
        </SectionShell>
      </div>

      <SectionShell title="연결 보호자" description="각 보호자 기준 상세와 해당 보호자 대상 알림톡 발송으로 이어집니다.">
        {guardians.length > 0 ? (
          <div className="grid gap-2">
            {guardians.map((guardian) => (
              <div key={guardian.id} className="grid gap-3 border border-[#E0E6EE] bg-[#FBFCFE] p-3 md:grid-cols-[minmax(120px,0.8fr)_minmax(80px,0.5fr)_minmax(140px,0.8fr)_minmax(110px,0.7fr)_auto] md:items-center">
                <div>
                  <p className="text-[15px] text-[#172033]" style={{ fontWeight: 820 }}>{guardian.name}</p>
                  <p className="mt-0.5 text-[12px] text-[#7A8898]">{guardian.relation}</p>
                </div>
                <span className="text-[13px] text-[#4E5866]">{guardian.channel}</span>
                <span className="text-[13px] tabular-nums text-[#303A49]">{guardian.phone}</span>
                <StatusBadge status={guardian.status} />
                <div className="flex flex-wrap gap-2 md:justify-end">
                  <ActionLink href={`/admin/guardians/${guardian.id}`} icon={ArrowRight}>상세</ActionLink>
                  <ActionLink href={`/admin/workflow?guardian=${guardian.id}`} icon={MessageCircle}>발송</ActionLink>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="border border-dashed border-[#DCE3EC] bg-[#FBFCFE] px-4 py-8 text-center text-[13px] text-[#7A8898]">
            연결된 보호자가 없습니다.
          </p>
        )}
      </SectionShell>

      <SectionShell title="최근 흐름">
        <ol className="grid gap-4 md:grid-cols-3">
          <TimelineItem icon={Home} title="입소 등록" text={`${resident.admissionDate} · ${resident.floor} ${resident.room}`} />
          <TimelineItem icon={MessageCircle} title="최근 보호자 연락" text={latestGuardian ? `${latestGuardian.lastSent} · ${latestGuardian.name}` : "발송 이력 없음"} />
          <TimelineItem icon={FileText} title="다음 추천 작업" text={readyGuardians > 0 ? "생활기록 확인 후 알림톡 발송" : "보호자 수신 상태 확인"} />
        </ol>
      </SectionShell>
    </>
  );
}

function GuardianDetail({ guardian }: { guardian: Guardian }) {
  const resident = initialResidents.find((item) => item.id === guardian.residentId);
  const linkedGuardians = resident ? initialGuardians.filter((item) => item.residentId === resident.id) : [];
  const completion = guardianCompletionScore(guardian, resident);
  const sendReady = guardian.status.includes("가능") ? 96 : 42;

  return (
    <>
      <ProfileHeader
        title={guardian.name}
        subtitle={resident ? `${resident.name} 보호자 · ${guardian.relation}` : guardian.relation}
        meta={`${guardian.phone} · ${guardian.channel} · 최근 발송 ${guardian.lastSent}`}
        badge={<StatusBadge status={guardian.status} />}
        icon={UsersRound}
        actions={
          <>
            <ActionLink href={`/admin/workflow?guardian=${guardian.id}`} icon={MessageCircle} primary>
              알림톡 발송하기
            </ActionLink>
            <ActionLink href="/admin/residents" icon={Edit3}>정보 수정</ActionLink>
          </>
        }
      />

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricTile label="연락 정보 완성도" value={`${completion}%`} helper="연락처·관계·연결 입소자 기준" icon={ShieldCheck} tone="green" progress={completion} />
        <MetricTile label="수신 준비도" value={`${sendReady}%`} helper={guardian.status} icon={CheckCircle2} tone={guardian.status.includes("가능") ? "green" : "amber"} progress={sendReady} />
        <MetricTile label="연결 입소자" value={resident ? "1명" : "0명"} helper={resident ? `${resident.floor} ${resident.room}` : "연결 필요"} icon={UserRound} tone="blue" progress={resident ? 100 : 0} />
        <MetricTile label="최근 발송" value={guardian.lastSent} helper={guardian.channel} icon={Clock3} tone="slate" progress={guardian.lastSent.includes("미") ? 20 : 76} />
      </section>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(360px,0.9fr)]">
        <SectionShell title="보호자 정보">
          <dl>
            <InfoRow label="이름" value={guardian.name} />
            <InfoRow label="관계" value={guardian.relation} />
            <InfoRow label="연락처" value={guardian.phone} />
            <InfoRow label="채널" value={guardian.channel} />
            <InfoRow label="상태" value={<StatusBadge status={guardian.status} />} />
            <InfoRow label="최근 발송" value={guardian.lastSent} />
          </dl>
        </SectionShell>

        <SectionShell title="발송 준비 요약">
          <div className="grid gap-3">
            <MiniSignal title="카카오톡 연결성" value={guardian.channel.includes("알림") ? 92 : 64} helper={`${guardian.channel} 채널 기준`} tone="green" />
            <MiniSignal title="응답 기대도" value={guardian.status.includes("가능") ? 88 : 46} helper="수신 가능 상태 기준" tone={guardian.status.includes("가능") ? "blue" : "amber"} />
            <MiniSignal title="확인 필요도" value={guardian.status.includes("필요") ? 82 : 18} helper="운영자 확인 우선순위" tone={guardian.status.includes("필요") ? "rose" : "slate"} />
          </div>
        </SectionShell>
      </div>

      {resident ? (
        <SectionShell title="연결 입소자" description="보호자에게 발송할 메시지는 연결 입소자의 생활기록을 기준으로 준비됩니다.">
          <div className="grid gap-4 border border-[#E0E6EE] bg-[#FBFCFE] p-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[18px] text-[#172033]" style={{ fontWeight: 840 }}>{resident.name}</p>
                <StatusBadge status={resident.status} />
              </div>
              <p className="mt-1 text-[13px] text-[#5F6D7E]">
                {resident.floor} {resident.room} · {resident.careLevel} · {resident.admissionDate} 입소
              </p>
              <p className="mt-2 text-[12.5px] text-[#7A8898]">
                같은 입소자에 연결된 보호자 {linkedGuardians.length}명
              </p>
            </div>
            <div className="flex flex-wrap gap-2 lg:justify-end">
              <ActionLink href={`/admin/residents/${resident.id}`} icon={UserRound}>입소자 상세</ActionLink>
              <ActionLink href={`/admin/workflow?resident=${resident.id}`} icon={MessageCircle}>입소자 기준 발송</ActionLink>
            </div>
          </div>
        </SectionShell>
      ) : null}

      <SectionShell title="최근 흐름">
        <ol className="grid gap-4 md:grid-cols-3">
          <TimelineItem icon={Phone} title="연락 채널" text={`${guardian.channel} · ${guardian.phone}`} />
          <TimelineItem icon={Bell} title="최근 발송" text={guardian.lastSent} />
          <TimelineItem icon={HeartPulse} title="다음 추천 작업" text={guardian.status.includes("가능") ? "입소자 생활기록 확인 후 발송" : "수신 상태 확인 후 발송"} />
        </ol>
      </SectionShell>
    </>
  );
}

export function AdminPersonDetailPage() {
  const entityId = getEntityId();
  const isGuardianPage = window.location.pathname.startsWith("/admin/guardians/");
  const resident = !isGuardianPage ? initialResidents.find((item) => item.id === entityId) : undefined;
  const guardian = isGuardianPage ? initialGuardians.find((item) => item.id === entityId) : undefined;

  if (!resident && !guardian) {
    return <NotFoundDetail />;
  }

  return (
    <div className="bg-[#F6F8FB] text-[#172033]">
      <div className="flex min-h-[var(--app-vh)] items-start">
        <AdminSidebar />
        <main className="admin-dashboard-enter min-w-0 flex-1">
          <div className="mx-auto grid max-w-[1320px] gap-5 px-5 py-7 sm:px-8 lg:py-9">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <a
                href="/admin/search"
                onClick={(event) => handleInternalNavigation(event, "/admin/search")}
                className="inline-flex h-9 items-center gap-2 border border-[#D8E0EA] bg-white px-3 text-[13px] text-[#4E5D70] transition hover:-translate-y-0.5 hover:border-[#C7D5E5] hover:bg-[#F8FAFC]"
                style={{ fontWeight: 740 }}
              >
                <ArrowLeft className="h-4 w-4" />
                검색으로 돌아가기
              </a>
              <span className="text-[12px] text-[#8A97A7]">
                {guardian ? "보호자 상세" : "입소자 상세"}
              </span>
            </div>

            {resident ? <ResidentDetail resident={resident} /> : null}
            {guardian ? <GuardianDetail guardian={guardian} /> : null}
          </div>
          <AdminFooter />
        </main>
      </div>
    </div>
  );
}
