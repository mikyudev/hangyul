import { useEffect, useState, type MouseEvent as ReactMouseEvent, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Edit3,
  Loader2,
  MessageCircle,
  UserRound,
  UsersRound,
  X,
  type LucideIcon,
} from "lucide-react";
import { AdminFooter } from "../components/admin-dashboard/admin-footer";
import { AdminSidebar } from "../components/admin-dashboard/admin-sidebar";
import type {
  Guardian,
  MessageChannel,
  Resident,
  ResidentStatus,
} from "../components/admin-residents/types";
import {
  getGuardianDetail,
  getResidentDetail,
  listResidents,
  updateGuardianConsent,
  type ConsentStatus,
  type GuardianDetail as ApiGuardianDetail,
  type ResidentDetail as ApiResidentDetail,
} from "../lib/management-api";

function deriveFloor(room: string | null | undefined): string {
  if (!room) return "층 미정";
  const trimmed = room.trim();
  if (!trimmed) return "층 미정";
  const match = trimmed.match(/^(\d{1,2})\d{2}/);
  if (match) return `${match[1]}층`;
  if (/^[A-Za-z]/.test(trimmed)) return "치매안심";
  return "기타";
}

function dotDate(iso: string | null | undefined): string {
  return iso ? iso.replaceAll("-", ".") : "";
}

function backendToResident(detail: ApiResidentDetail): Resident {
  return {
    id: String(detail.residentId),
    name: detail.name,
    floor: deriveFloor(detail.room),
    room: detail.room ?? "",
    birthDate: detail.birthDate ? dotDate(detail.birthDate) : "1900.01.01",
    admissionDate: dotDate(detail.admittedAt),
    careLevel: "장기요양 등급 미정",
    status: "일반",
    guardianIds: detail.guardians.map((g) => String(g.guardianId)),
  };
}

function backendToGuardian(
  detail: ApiGuardianDetail,
  linkedResidentId: string,
  relationship: string | null,
): Guardian {
  return {
    id: String(detail.guardianId),
    name: detail.name,
    relation: relationship ?? "가족",
    phone: detail.phone,
    residentId: linkedResidentId,
    channel: "알림톡",
    consentStatus: "PENDING",
    lastSent: "미발송",
  };
}

type Tone = "green" | "amber" | "rose" | "slate";

const ADMIN_NAVIGATION_EVENT = "hangyeol:admin-navigate";
const residentStatusOptions: ResidentStatus[] = ["일반", "특이사항", "검토 필요"];
const consentStatusOptions: ConsentStatus[] = ["CONSENTED", "REVOKED", "PENDING", "MATCHING_FAILED"];
const channelOptions: MessageChannel[] = ["알림톡", "문자"];
const careLevelOptions = [
  "장기요양 1등급",
  "장기요양 2등급",
  "장기요양 3등급",
  "장기요양 4등급",
  "장기요양 5등급",
  "인지지원",
];

const toneClass: Record<Tone, string> = {
  green: "border-[#D8E8DD] bg-[#F4FAF6] text-[#2F6B48]",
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

function getInitials(name: string) {
  return Array.from(name).slice(0, 2).join("");
}

function statusTone(status: string): Tone {
  if (status.includes("가능") || status.includes("일반")) return "green";
  if (status.includes("필요") || status.includes("검토")) return "amber";
  if (status.includes("특이")) return "rose";
  return "slate";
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

function ActionButton({
  icon: Icon,
  children,
  onClick,
  primary = false,
}: {
  icon: LucideIcon;
  children: ReactNode;
  onClick: () => void;
  primary?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex h-10 items-center justify-center gap-2 border px-4 text-[13px] transition hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#263247] ${
        primary
          ? "border-[#263247] bg-[#263247] text-white hover:bg-[#1E283A]"
          : "border-[#D8E0EA] bg-white text-[#435064] hover:border-[#C7D5E5] hover:bg-[#F8FAFC]"
      }`}
      style={{ fontWeight: 760 }}
    >
      <Icon className="h-4 w-4" />
      {children}
    </button>
  );
}

function TextInput({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <input
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="h-9 w-full min-w-0 border border-[#CAD3DF] bg-white px-3 text-[13px] text-[#172033] outline-none transition focus:border-[#586A91] focus:ring-2 focus:ring-[#586A91]/12"
    />
  );
}

function SelectInput<T extends string>({
  value,
  options,
  onChange,
  optionLabel,
}: {
  value: T;
  options: readonly T[];
  onChange: (value: T) => void;
  optionLabel?: (value: T) => string;
}) {
  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value as T)}
      className="h-9 w-full min-w-0 border border-[#CAD3DF] bg-white px-3 text-[13px] text-[#172033] outline-none transition focus:border-[#586A91] focus:ring-2 focus:ring-[#586A91]/12"
    >
      {options.map((option) => (
        <option key={option} value={option}>
          {optionLabel ? optionLabel(option) : option}
        </option>
      ))}
    </select>
  );
}

function DetailRow({
  label,
  value,
  editing,
  editor,
}: {
  label: string;
  value: ReactNode;
  editing?: boolean;
  editor?: ReactNode;
}) {
  return (
    <div className="grid grid-cols-[92px_minmax(0,1fr)] items-center gap-3 border-b border-[#EEF2F6] py-3 last:border-b-0">
      <dt className="text-[12px] text-[#8794A4]" style={{ fontWeight: 720 }}>
        {label}
      </dt>
      <dd className="min-w-0 text-[13.5px] text-[#253244]" style={{ fontWeight: 680 }}>
        {editing && editor ? editor : <span className="block truncate">{value}</span>}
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

const consentLabel: Record<ConsentStatus, string> = {
  CONSENTED: "수신 승인",
  REVOKED: "수신 거절",
  PENDING: "확인 대기",
  MATCHING_FAILED: "매칭 실패",
};

const consentClass: Record<ConsentStatus, string> = {
  CONSENTED: "bg-[#E9F1EC] text-[#2F6B48] border-[#C7DBCC]",
  REVOKED: "bg-[#FCEEEE] text-[#B23A3A] border-[#E2C5C5]",
  PENDING: "bg-[#FFF2DA] text-[#9A661F] border-[#F0E1BE]",
  MATCHING_FAILED: "bg-[#F4F6F9] text-[#4E5866] border-[#DCE3EC]",
};

function ConsentToggle({
  status,
  busy,
  onChange,
}: {
  status: ConsentStatus | undefined;
  busy: boolean;
  onChange: (next: ConsentStatus) => void;
}) {
  const current = status ?? "PENDING";
  const next: ConsentStatus = current === "CONSENTED" ? "REVOKED" : "CONSENTED";
  const nextLabel = next === "CONSENTED" ? "승인으로 변경" : "거절로 변경";
  return (
    <div className="flex items-center gap-2">
      <span
        className={`inline-flex items-center border px-2 py-0.5 text-[11.5px] ${consentClass[current]}`}
        style={{ fontWeight: 720 }}
      >
        {consentLabel[current]}
      </span>
      <button
        type="button"
        onClick={() => onChange(next)}
        disabled={busy}
        className="inline-flex h-7 items-center gap-1 border border-[#C9D1DC] bg-white px-2 text-[11.5px] text-[#263247] transition hover:bg-[#F4F6F8] disabled:cursor-not-allowed disabled:opacity-50"
        style={{ fontWeight: 720 }}
      >
        {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
        {nextLabel}
      </button>
    </div>
  );
}

function ResidentDetail({
  resident,
  linkedGuardians,
  consentByGuardianId,
  onConsentChange,
  consentBusyGuardianId,
}: {
  resident: Resident;
  linkedGuardians: Guardian[];
  consentByGuardianId: Record<string, ConsentStatus | undefined>;
  onConsentChange: (guardianId: string, next: ConsentStatus) => void;
  consentBusyGuardianId: string | null;
}) {
  const [draft, setDraft] = useState<Resident>(resident);
  const [editing, setEditing] = useState(false);
  const guardians = linkedGuardians;
  const latestGuardian = guardians[0];

  return (
    <>
      <ProfileHeader
        title={draft.name}
        subtitle={`${draft.floor} ${draft.room} · ${draft.careLevel}`}
        meta={`${draft.admissionDate} 입소 · 만 ${getAge(draft.birthDate)}세`}
        badge={<StatusBadge status={draft.status} />}
        icon={UserRound}
        actions={
          <>
            <ActionLink href={`/admin/workflow?resident=${draft.id}`} icon={MessageCircle} primary>
              알림톡 발송하기
            </ActionLink>
            <ActionButton icon={editing ? Check : Edit3} onClick={() => setEditing((current) => !current)}>
              {editing ? "수정 완료" : "정보 수정"}
            </ActionButton>
            {editing ? (
              <ActionButton
                icon={X}
                onClick={() => {
                  setDraft(resident);
                  setEditing(false);
                }}
              >
                취소
              </ActionButton>
            ) : null}
          </>
        }
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
        <SectionShell title="기본 정보">
          <dl>
            <DetailRow
              label="이름"
              value={draft.name}
              editing={editing}
              editor={<TextInput value={draft.name} onChange={(name) => setDraft((current) => ({ ...current, name }))} />}
            />
            <DetailRow
              label="생년월일"
              value={draft.birthDate}
              editing={editing}
              editor={<TextInput value={draft.birthDate} onChange={(birthDate) => setDraft((current) => ({ ...current, birthDate }))} />}
            />
            <DetailRow label="나이" value={`만 ${getAge(draft.birthDate)}세`} />
            <DetailRow
              label="층"
              value={draft.floor}
              editing={editing}
              editor={<TextInput value={draft.floor} onChange={(floor) => setDraft((current) => ({ ...current, floor }))} />}
            />
            <DetailRow
              label="호실"
              value={draft.room}
              editing={editing}
              editor={<TextInput value={draft.room} onChange={(room) => setDraft((current) => ({ ...current, room }))} />}
            />
            <DetailRow
              label="입소일"
              value={draft.admissionDate}
              editing={editing}
              editor={<TextInput value={draft.admissionDate} onChange={(admissionDate) => setDraft((current) => ({ ...current, admissionDate }))} />}
            />
            <DetailRow
              label="등급"
              value={draft.careLevel}
              editing={editing}
              editor={<SelectInput value={draft.careLevel} options={careLevelOptions} onChange={(careLevel) => setDraft((current) => ({ ...current, careLevel }))} />}
            />
            <DetailRow
              label="상태"
              value={<StatusBadge status={draft.status} />}
              editing={editing}
              editor={<SelectInput value={draft.status} options={residentStatusOptions} onChange={(status) => setDraft((current) => ({ ...current, status }))} />}
            />
          </dl>
        </SectionShell>

        <SectionShell title="연결 보호자" description="보호자 상세와 알림톡 발송으로 이어집니다.">
          {guardians.length > 0 ? (
            <div className="grid gap-2">
              {guardians.map((guardian) => {
                const consent = consentByGuardianId[guardian.id];
                const busy = consentBusyGuardianId === guardian.id;
                return (
                  <div key={guardian.id} className="grid gap-3 border border-[#E0E6EE] bg-[#FBFCFE] p-3 md:grid-cols-[minmax(120px,0.8fr)_minmax(110px,0.55fr)_minmax(130px,0.75fr)_minmax(160px,0.7fr)_auto] md:items-center">
                    <div>
                      <p className="text-[15px] text-[#172033]" style={{ fontWeight: 820 }}>{guardian.name}</p>
                      <p className="mt-0.5 text-[12px] text-[#7A8898]">{guardian.relation}</p>
                    </div>
                    <span className="text-[13px] text-[#4E5866]">{guardian.channel}</span>
                    <span className="text-[13px] tabular-nums text-[#303A49]">{guardian.phone}</span>
                    <ConsentToggle
                      status={consent}
                      busy={busy}
                      onChange={(next) => onConsentChange(guardian.id, next)}
                    />
                    <div className="flex flex-wrap gap-2 md:justify-end">
                      <ActionLink href={`/admin/guardians/${guardian.id}`} icon={ArrowRight}>상세</ActionLink>
                      <ActionLink href={`/admin/workflow?guardian=${guardian.id}`} icon={MessageCircle}>발송</ActionLink>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="border border-dashed border-[#DCE3EC] bg-[#FBFCFE] px-4 py-8 text-center text-[13px] text-[#7A8898]">
              연결된 보호자가 없습니다.
            </p>
          )}
        </SectionShell>
      </div>

      <SectionShell title="최근 발송">
        <dl>
          <DetailRow label="대상" value={latestGuardian?.name ?? "없음"} />
          <DetailRow label="채널" value={latestGuardian?.channel ?? "없음"} />
          <DetailRow label="발송 시각" value={latestGuardian?.lastSent ?? "없음"} />
        </dl>
      </SectionShell>
    </>
  );
}

function GuardianDetail({
  guardian,
  linkedResident,
  allResidents,
}: {
  guardian: Guardian;
  linkedResident: Resident | undefined;
  allResidents: Resident[];
}) {
  const [draft, setDraft] = useState<Guardian>(guardian);
  const [editing, setEditing] = useState(false);
  const resident = linkedResident;
  const linkedGuardians: Guardian[] = []; // 같은 입소자의 다른 보호자 — 현재 detail API에서 조회하지 않음, placeholder

  return (
    <>
      <ProfileHeader
        title={draft.name}
        subtitle={resident ? `${resident.name} 보호자 · ${draft.relation}` : draft.relation}
        meta={`${draft.phone} · ${draft.channel} · 최근 발송 ${draft.lastSent}`}
        badge={<StatusBadge status={consentLabel[draft.consentStatus]} />}
        icon={UsersRound}
        actions={
          <>
            <ActionLink href={`/admin/workflow?guardian=${draft.id}`} icon={MessageCircle} primary>
              알림톡 발송하기
            </ActionLink>
            <ActionButton icon={editing ? Check : Edit3} onClick={() => setEditing((current) => !current)}>
              {editing ? "수정 완료" : "정보 수정"}
            </ActionButton>
            {editing ? (
              <ActionButton
                icon={X}
                onClick={() => {
                  setDraft(guardian);
                  setEditing(false);
                }}
              >
                취소
              </ActionButton>
            ) : null}
          </>
        }
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
        <SectionShell title="보호자 정보">
          <dl>
            <DetailRow
              label="이름"
              value={draft.name}
              editing={editing}
              editor={<TextInput value={draft.name} onChange={(name) => setDraft((current) => ({ ...current, name }))} />}
            />
            <DetailRow
              label="관계"
              value={draft.relation}
              editing={editing}
              editor={<TextInput value={draft.relation} onChange={(relation) => setDraft((current) => ({ ...current, relation }))} />}
            />
            <DetailRow
              label="연락처"
              value={draft.phone}
              editing={editing}
              editor={<TextInput value={draft.phone} onChange={(phone) => setDraft((current) => ({ ...current, phone }))} />}
            />
            <DetailRow
              label="입소자"
              value={resident ? resident.name : "연결 필요"}
              editing={editing}
              editor={
                <SelectInput
                  value={draft.residentId}
                  options={allResidents.map((item) => item.id)}
                  onChange={(residentId) => setDraft((current) => ({ ...current, residentId }))}
                />
              }
            />
            <DetailRow
              label="채널"
              value={draft.channel}
              editing={editing}
              editor={<SelectInput value={draft.channel} options={channelOptions} onChange={(channel) => setDraft((current) => ({ ...current, channel }))} />}
            />
            <DetailRow
              label="상태"
              value={<StatusBadge status={consentLabel[draft.consentStatus]} />}
              editing={editing}
              editor={
                <SelectInput
                  value={draft.consentStatus}
                  options={consentStatusOptions}
                  optionLabel={(value) => consentLabel[value]}
                  onChange={(consentStatus) => setDraft((current) => ({ ...current, consentStatus }))}
                />
              }
            />
            <DetailRow
              label="최근 발송"
              value={draft.lastSent}
              editing={editing}
              editor={<TextInput value={draft.lastSent} onChange={(lastSent) => setDraft((current) => ({ ...current, lastSent }))} />}
            />
          </dl>
        </SectionShell>

        {resident ? (
          <SectionShell title="연결 입소자" description="보호자에게 발송할 메시지는 연결 입소자 기준으로 준비됩니다.">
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
      </div>
    </>
  );
}

export function AdminPersonDetailPage() {
  const entityId = getEntityId();
  const isGuardianPage = window.location.pathname.startsWith("/admin/guardians/");
  const idNum = Number(entityId);

  const [resident, setResident] = useState<Resident | undefined>();
  const [linkedGuardians, setLinkedGuardians] = useState<Guardian[]>([]);
  const [consentByGuardianId, setConsentByGuardianId] = useState<Record<string, ConsentStatus | undefined>>({});
  const [consentBusyGuardianId, setConsentBusyGuardianId] = useState<string | null>(null);
  const [guardian, setGuardian] = useState<Guardian | undefined>();
  const [linkedResident, setLinkedResident] = useState<Resident | undefined>();
  const [allResidents, setAllResidents] = useState<Resident[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!Number.isFinite(idNum)) {
      setNotFound(true);
      setIsLoading(false);
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        if (isGuardianPage) {
          const [detail, residentsList] = await Promise.all([
            getGuardianDetail(idNum),
            listResidents(),
          ]);
          if (cancelled) return;
          // 입소자 단순 매핑(상세 호출 없이 summary만 기반)
          const allMapped: Resident[] = residentsList.residents.map((r) => ({
            id: String(r.residentId),
            name: r.name,
            floor: deriveFloor(r.room),
            room: r.room ?? "",
            birthDate: r.birthDate ? dotDate(r.birthDate) : "1900.01.01",
            admissionDate: dotDate(r.admittedAt),
            careLevel: "장기요양 등급 미정",
            status: "일반",
            guardianIds: [],
          }));
          const firstLink = detail.residents[0];
          const linkedRes = firstLink
            ? allMapped.find((r) => r.id === String(firstLink.residentId))
            : undefined;
          setGuardian(
            backendToGuardian(
              detail,
              firstLink ? String(firstLink.residentId) : "",
              firstLink?.relationship ?? null,
            ),
          );
          setLinkedResident(linkedRes);
          setAllResidents(allMapped);
        } else {
          const detail = await getResidentDetail(idNum);
          if (cancelled) return;
          setResident(backendToResident(detail));
          setLinkedGuardians(
            detail.guardians.map((g) => ({
              id: String(g.guardianId),
              name: g.name,
              relation: g.relationship ?? "가족",
              phone: g.phone,
              residentId: String(detail.residentId),
              channel: "알림톡",
              consentStatus: g.consentStatus ?? "PENDING",
              lastSent: "미발송",
            })),
          );
          // consentStatus를 별도 맵으로 보관 (UI Guardian 타입 변경을 피함)
          const consentMap: Record<string, ConsentStatus | undefined> = {};
          for (const g of detail.guardians) {
            consentMap[String(g.guardianId)] = g.consentStatus;
          }
          setConsentByGuardianId(consentMap);
        }
      } catch {
        if (!cancelled) setNotFound(true);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [idNum, isGuardianPage]);

  // 보호자별 수신 상태 토글 (PATCH /api/management/residents/{rid}/guardians/{gid}/consent)
  const handleConsentChange = async (guardianId: string, next: ConsentStatus) => {
    if (!resident) return;
    const ridNum = Number(resident.id);
    const gidNum = Number(guardianId);
    if (!Number.isFinite(ridNum) || !Number.isFinite(gidNum)) return;
    setConsentBusyGuardianId(guardianId);
    // 낙관적 업데이트
    const prev = consentByGuardianId[guardianId];
    setConsentByGuardianId((m) => ({ ...m, [guardianId]: next }));
    try {
      const updated = await updateGuardianConsent(ridNum, gidNum, next);
      // 응답의 guardians[]로 다시 동기화
      const consentMap: Record<string, ConsentStatus | undefined> = {};
      for (const g of updated.guardians) {
        consentMap[String(g.guardianId)] = g.consentStatus;
      }
      setConsentByGuardianId(consentMap);
    } catch {
      // 실패 시 롤백
      setConsentByGuardianId((m) => ({ ...m, [guardianId]: prev }));
    } finally {
      setConsentBusyGuardianId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="bg-[#F6F8FB] text-[#172033]">
        <div className="flex min-h-[var(--app-vh)] items-start">
          <AdminSidebar />
          <main className="admin-dashboard-enter min-w-0 flex-1">
            <div className="mx-auto grid max-w-[1320px] gap-5 px-5 py-7 sm:px-8 lg:py-9">
              <div className="flex items-center justify-center gap-2 border border-[#DCE3EC] bg-white px-4 py-12 text-[13px] text-[#687383]">
                <Loader2 className="h-4 w-4 animate-spin" />
                상세 정보를 불러오는 중입니다.
              </div>
            </div>
          </main>
        </div>
      </div>
    );
  }

  if (notFound || (!resident && !guardian)) {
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

            {resident ? (
              <ResidentDetail
                resident={resident}
                linkedGuardians={linkedGuardians}
                consentByGuardianId={consentByGuardianId}
                onConsentChange={(gid, next) => { void handleConsentChange(gid, next); }}
                consentBusyGuardianId={consentBusyGuardianId}
              />
            ) : null}
            {guardian ? (
              <GuardianDetail
                guardian={guardian}
                linkedResident={linkedResident}
                allResidents={allResidents}
              />
            ) : null}
          </div>
          <AdminFooter />
        </main>
      </div>
    </div>
  );
}
