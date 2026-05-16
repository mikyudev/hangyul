import { type MouseEvent as ReactMouseEvent, type ReactNode } from "react";
import { Loader2, type LucideIcon } from "lucide-react";
import type { ConsentStatus } from "../../lib/management-api";

type Tone = "green" | "amber" | "rose" | "slate";

const ADMIN_NAVIGATION_EVENT = "hangyeol:admin-navigate";

const toneClass: Record<Tone, string> = {
  green: "border-[#D8E8DD] bg-[#F4FAF6] text-[#2F6B48]",
  amber: "border-[#F0E1BE] bg-[#FFFBF1] text-[#956816]",
  rose: "border-[#EED7DA] bg-[#FFF6F7] text-[#A34C58]",
  slate: "border-[#DCE3EC] bg-[#F8FAFC] text-[#4B5B6E]",
};

export const consentLabel: Record<ConsentStatus, string> = {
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

function navigateAdmin(href: string) {
  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (current !== href) {
    window.history.pushState(null, "", href);
  }

  window.dispatchEvent(new Event(ADMIN_NAVIGATION_EVENT));
  window.scrollTo({ top: 0, behavior: "auto" });
}

export function handleInternalNavigation(event: ReactMouseEvent<HTMLAnchorElement>, href: string) {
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

export function getAge(birthDate: string) {
  const [year, month, day] = birthDate.split(".").map(Number);
  if (
    !Number.isFinite(year) ||
    !Number.isFinite(month) ||
    !Number.isFinite(day) ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return 0;
  }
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

function statusTone(status: string | undefined): Tone {
  if (!status) return "slate";
  if (status.includes("가능") || status.includes("일반")) return "green";
  if (status.includes("필요") || status.includes("검토")) return "amber";
  if (status.includes("특이")) return "rose";
  return "slate";
}

export function SectionShell({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="min-w-0 overflow-hidden border border-[#DCE3EC] bg-white">
      <div className="border-b border-[#E7ECF2] px-5 py-4">
        <h2 className="text-[16px] text-[#172033]" style={{ fontWeight: 820 }}>
          {title}
        </h2>
        {description ? <p className="mt-1 text-[12.5px] text-[#7A8898]">{description}</p> : null}
      </div>
      <div className="min-w-0 p-5">{children}</div>
    </section>
  );
}

export function ActionLink({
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
      className={`inline-flex h-10 max-w-full shrink-0 items-center justify-center gap-2 whitespace-nowrap border px-4 text-[13px] transition hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#263247] ${
        primary
          ? "border-[#263247] bg-[#263247] text-white hover:bg-[#1E283A]"
          : "border-[#D8E0EA] bg-white text-[#435064] hover:border-[#C7D5E5] hover:bg-[#F8FAFC]"
      }`}
      style={{ fontWeight: 760 }}
    >
      <Icon className="h-4 w-4 shrink-0" />
      {children}
    </a>
  );
}

export function ActionButton({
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
      className={`inline-flex h-10 max-w-full shrink-0 items-center justify-center gap-2 whitespace-nowrap border px-4 text-[13px] transition hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#263247] ${
        primary
          ? "border-[#263247] bg-[#263247] text-white hover:bg-[#1E283A]"
          : "border-[#D8E0EA] bg-white text-[#435064] hover:border-[#C7D5E5] hover:bg-[#F8FAFC]"
      }`}
      style={{ fontWeight: 760 }}
    >
      <Icon className="h-4 w-4 shrink-0" />
      {children}
    </button>
  );
}

export function TextInput({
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

export function SelectInput<T extends string>({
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

export function DetailRow({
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
        {editing && editor ? editor : <span className="block min-w-0 break-words">{value}</span>}
      </dd>
    </div>
  );
}

export function StatusBadge({ status }: { status?: string }) {
  const label = status && status.trim().length > 0 ? status : "확인 필요";
  return (
    <span className={`inline-flex h-7 items-center border px-2.5 text-[12px] ${toneClass[statusTone(label)]}`} style={{ fontWeight: 760 }}>
      {label}
    </span>
  );
}

export function ProfileHeader({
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
    <section className="min-w-0 overflow-hidden border border-[#DCE3EC] bg-white">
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
              <h1 className="min-w-0 max-w-full truncate text-[28px] leading-tight text-[#172033]" style={{ fontWeight: 860 }}>
                {title}
              </h1>
              {badge}
            </div>
            <p className="mt-1 break-words text-[14px] text-[#526174]">{subtitle}</p>
            <p className="mt-2 break-words text-[12.5px] text-[#8491A2]">{meta}</p>
          </div>
        </div>
        <div className="flex min-w-0 flex-wrap gap-2 lg:justify-end">{actions}</div>
      </div>
    </section>
  );
}

export function ConsentToggle({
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
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <span
        className={`inline-flex shrink-0 items-center whitespace-nowrap border px-2 py-0.5 text-[11.5px] ${consentClass[current]}`}
        style={{ fontWeight: 720 }}
      >
        {consentLabel[current]}
      </span>
      <button
        type="button"
        onClick={() => onChange(next)}
        disabled={busy}
        className="inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap border border-[#C9D1DC] bg-white px-2 text-[11.5px] text-[#263247] transition hover:bg-[#F4F6F8] disabled:cursor-not-allowed disabled:opacity-50"
        style={{ fontWeight: 720 }}
      >
        {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
        {nextLabel}
      </button>
    </div>
  );
}
