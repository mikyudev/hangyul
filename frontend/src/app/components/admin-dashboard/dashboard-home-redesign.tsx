import { useMemo, useState, type DragEvent, type ReactNode } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Bell,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileSpreadsheet,
  HeartPulse,
  ListChecks,
  MessageCircle,
  MessageCircleHeart,
  MoreVertical,
  Plus,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  UploadCloud,
  UserRound,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { initialInquiries, inquiryStatusStyles } from "../../lib/inquiries";
import { categoryDotColor, initialNotices } from "../../lib/notices";

type UploadKey = "residents" | "guardians" | "schedule";
type HeroCardConfig = {
  id: UploadKey;
  title: string;
  desc: string;
  required: string;
  icon: LucideIcon;
};
type WidgetSpan = "col-span-3" | "col-span-4" | "col-span-6" | "col-span-12";

const heroCards: HeroCardConfig[] = [
  {
    id: "residents",
    title: "입소자",
    desc: "입소자 기본 명단을 등록합니다.",
    required: "필수 컬럼: 이름, 생년월일, 장기요양등급, 호실, 입소일",
    icon: UserRound,
  },
  {
    id: "guardians",
    title: "보호자",
    desc: "보호자 연락처와 수신 채널을 연결합니다.",
    required: "필수 컬럼: 보호자명, 관계, 연락처, 입소자명, 수신 채널",
    icon: UsersRound,
  },
  {
    id: "schedule",
    title: "프로젝트 일정",
    desc: "이번 달 운영 일정을 정리합니다.",
    required: "필수 컬럼: 일정명, 날짜, 유형, 담당자, 메모",
    icon: CalendarDays,
  },
];

const calendarEvents: Record<number, Array<{ label: string; tone: string }>> = {
  2: [{ label: "장기요양급여 기록 업로드", tone: "bg-[#22C55E]" }],
  4: [{ label: "가족 상담", tone: "bg-[#8B5CF6]" }],
  6: [{ label: "알림톡 송신 예정", tone: "bg-[#256FC1]" }],
  9: [{ label: "외출 동행", tone: "bg-[#D58A42]" }],
  13: [{ label: "시스템 점검", tone: "bg-[#64748B]" }],
  17: [{ label: "물리치료 기록 확인", tone: "bg-[#22C55E]" }],
  21: [{ label: "주간 알림 검토", tone: "bg-[#256FC1]" }],
  24: [{ label: "기관 공지 배포", tone: "bg-[#64748B]" }],
  28: [{ label: "보호자 미연결 점검", tone: "bg-[#D58A42]" }],
};

const ratioData = [
  { name: "일반", value: 61, color: "#22C55E" },
  { name: "특이사항", value: 7, color: "#D58A42" },
];
const mealAmountData = [
  { name: "정량", value: 8, color: "#22C55E" },
  { name: "반정량", value: 1, color: "#D58A42" },
  { name: "거부", value: 0, color: "#EF4444" },
];
const cognitiveData = [
  { name: "수행", value: 1, color: "#22C55E" },
  { name: "미수행", value: 4, color: "#E2E8F0" },
];
const mealPatternData = [
  { day: "04/01", value: 1, label: "기록 없음" },
  { day: "04/02", value: 2, label: "유동식/미음" },
  { day: "04/03", value: 4, label: "일반/다진/죽" },
  { day: "04/04", value: 2, label: "유동식" },
  { day: "04/05", value: 1, label: "기록 없음" },
];
const vitalsData = [
  { day: "04/01", temp: 36.4, bp: 122 },
  { day: "04/02", temp: 36.5, bp: 124 },
  { day: "04/03", temp: 36.7, bp: 126 },
  { day: "04/04", temp: 36.5, bp: 121 },
  { day: "04/05", temp: 36.6, bp: 123 },
];
const sendTrendData = [
  { day: "월", sent: 16 },
  { day: "화", sent: 14 },
  { day: "수", sent: 21 },
  { day: "목", sent: 17 },
  { day: "금", sent: 18 },
  { day: "토", sent: 0 },
  { day: "일", sent: 0 },
];
const floorData = [
  { floor: "2층", count: 18 },
  { floor: "3층", count: 24 },
  { floor: "4층", count: 16 },
  { floor: "치매안심", count: 10 },
];
const authorData = [
  { name: "이O자", count: 3 },
  { name: "김어쩔", count: 1 },
  { name: "임O수", count: 1 },
  { name: "박O현", count: 1 },
];
const serviceData = [
  { label: "건강관리", count: 0 },
  { label: "간호관리", count: 0 },
  { label: "응급서비스", count: 0 },
];
const statusDistribution = [
  { label: "검토 필요", value: 5, color: "#D58A42" },
  { label: "편집 필요", value: 3, color: "#8B5CF6" },
  { label: "송신 예정", value: 12, color: "#256FC1" },
  { label: "송신 완료", value: 18, color: "#22C55E" },
];
const totalStatus = statusDistribution.reduce((sum, item) => sum + item.value, 0);

function DashboardCard({
  id,
  title,
  span = "col-span-4",
  action,
  children,
}: {
  id: string;
  title: string;
  span?: WidgetSpan;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      data-widget-id={id}
      className={`${span} rounded-xl border border-slate-200 bg-white p-5 shadow-sm`}
    >
      <header className="mb-4 flex items-start justify-between gap-3">
        <h3 className="text-base font-semibold text-slate-900">{title}</h3>
        {action ?? <MoreVertical className="h-4 w-4 text-slate-400" />}
      </header>
      {children}
    </section>
  );
}

function MiniDonut({ data }: { data: Array<{ name: string; value: number; color: string }> }) {
  return (
    <ResponsiveContainer width="100%" height={120}>
      <PieChart>
        <Pie data={data} dataKey="value" innerRadius={34} outerRadius={52} paddingAngle={3} strokeWidth={0}>
          {data.map((entry) => (
            <Cell key={entry.name} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip formatter={(value: number, name: string) => [`${value}`, name]} />
      </PieChart>
    </ResponsiveContainer>
  );
}

function UploadState({
  config,
  onUpload,
}: {
  config: HeroCardConfig;
  onUpload: () => void;
}) {
  const [dragging, setDragging] = useState(false);
  const Icon = config.icon;

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    onUpload();
  }

  return (
    <label
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={`mt-4 flex min-h-[184px] cursor-pointer flex-col items-center justify-center border border-dashed p-5 text-center transition ${
        dragging ? "border-[#22C55E] bg-[#F0FDF4]" : "border-slate-300 bg-slate-50 hover:border-[#22C55E]"
      }`}
    >
      <Icon className="h-8 w-8 text-[#22C55E]" />
      <p className="mt-3 text-sm font-semibold text-slate-900">엑셀 파일을 끌어다 놓으세요</p>
      <p className="mt-1 text-xs leading-relaxed text-slate-500">{config.required}</p>
      <span className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-md bg-slate-900 px-3 text-xs font-semibold text-white">
        <FileSpreadsheet className="h-3.5 w-3.5" />
        엑셀 파일 선택
      </span>
      <input type="file" accept=".xlsx,.xls,.csv" className="sr-only" onChange={onUpload} />
    </label>
  );
}

function ResidentMiniState() {
  return (
    <div className="mt-4 grid grid-cols-[0.8fr_1fr] items-center gap-4">
      <div>
        <p className="text-sm text-slate-500">전체 입소자</p>
        <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
          68<span className="ml-1 text-sm font-semibold text-slate-400">명</span>
        </p>
        <p className="mt-4 text-xs text-slate-400">최근 업로드: 2일 전</p>
      </div>
      <MiniDonut
        data={[
          { name: "1등급", value: 12, color: "#22C55E" },
          { name: "2등급", value: 21, color: "#256FC1" },
          { name: "3등급", value: 27, color: "#D58A42" },
          { name: "기타", value: 8, color: "#94A3B8" },
        ]}
      />
    </div>
  );
}

function GuardianMiniState() {
  return (
    <div className="mt-4">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-sm text-slate-500">보호자 연결 수</p>
          <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
            74<span className="ml-1 text-sm font-semibold text-slate-400">명</span>
          </p>
        </div>
        <span className="rounded-md bg-orange-50 px-2 py-1 text-xs font-semibold text-orange-700">미연결 3명</span>
      </div>
      <div className="mt-6">
        <div className="mb-2 flex justify-between text-xs text-slate-500">
          <span>입소자 매칭률</span>
          <span className="font-semibold text-slate-900">96%</span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full w-[96%] rounded-full bg-[#22C55E]" />
        </div>
      </div>
      <p className="mt-4 text-xs text-slate-400">최근 업로드: 오늘 09:20</p>
    </div>
  );
}

function ScheduleMiniState() {
  return (
    <div className="mt-4 space-y-3">
      {[
        ["04.13", "시스템 점검", "점검"],
        ["04.21", "주간 알림 검토", "송신"],
        ["04.28", "보호자 미연결 점검", "마감"],
      ].map(([date, title, tag]) => (
        <div key={title} className="grid grid-cols-[52px_1fr_auto] items-center gap-3 rounded-lg bg-slate-50 px-3 py-2">
          <span className="text-xs font-semibold tabular-nums text-slate-500">{date}</span>
          <span className="truncate text-sm font-semibold text-slate-900">{title}</span>
          <span className="rounded bg-white px-2 py-0.5 text-[11px] text-slate-500">{tag}</span>
        </div>
      ))}
      <div className="rounded-lg bg-green-50 px-3 py-2 text-sm font-semibold text-green-700">
        다가오는 마감 D-3
      </div>
    </div>
  );
}

function HeroDataCard({
  config,
  hasData,
  onUpload,
  onDelete,
}: {
  config: HeroCardConfig;
  hasData: boolean;
  onUpload: () => void;
  onDelete: () => void;
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">{config.title}</h2>
          <p className="mt-1 text-sm text-slate-500">{config.desc}</p>
        </div>
        <div className="group relative">
          <button type="button" className="flex h-8 w-8 items-center justify-center rounded-md hover:bg-slate-100" aria-label={`${config.title} 메뉴`}>
            <MoreVertical className="h-4 w-4 text-slate-500" />
          </button>
          <div className="pointer-events-none absolute right-0 top-full z-20 mt-1 w-32 rounded-lg border border-slate-200 bg-white p-1 opacity-0 shadow-lg transition group-hover:pointer-events-auto group-hover:opacity-100">
            <button type="button" onClick={onUpload} className="block w-full rounded px-2 py-1.5 text-left text-xs text-slate-600 hover:bg-slate-50">
              재업로드
            </button>
            <button type="button" className="block w-full rounded px-2 py-1.5 text-left text-xs text-slate-600 hover:bg-slate-50">
              다운로드
            </button>
            <button type="button" onClick={onDelete} className="block w-full rounded px-2 py-1.5 text-left text-xs text-red-600 hover:bg-red-50">
              삭제
            </button>
          </div>
        </div>
      </div>
      {hasData ? (
        config.id === "residents" ? (
          <ResidentMiniState />
        ) : config.id === "guardians" ? (
          <GuardianMiniState />
        ) : (
          <ScheduleMiniState />
        )
      ) : (
        <UploadState config={config} onUpload={onUpload} />
      )}
    </section>
  );
}

function HeroCards() {
  const [dataReady, setDataReady] = useState<Record<UploadKey, boolean>>({
    residents: false,
    guardians: false,
    schedule: true,
  });

  return (
    <>
      <div className="grid gap-5 xl:grid-cols-3">
        {heroCards.map((card) => (
          <HeroDataCard
            key={card.id}
            config={card}
            hasData={dataReady[card.id]}
            onUpload={() => setDataReady((current) => ({ ...current, [card.id]: true }))}
            onDelete={() => setDataReady((current) => ({ ...current, [card.id]: false }))}
          />
        ))}
      </div>
      <a
        href="/admin/residents"
        className="mt-3 inline-flex items-center gap-1 text-sm text-slate-400 transition hover:text-slate-600"
      >
        전체 입소자/보호자 목록
        <ArrowRight className="h-4 w-4" />
      </a>
    </>
  );
}

function MonthlyCalendar() {
  const blanks = Array.from({ length: 3 });
  const days = Array.from({ length: 30 }, (_, index) => index + 1);
  const weekLabels = ["일", "월", "화", "수", "목", "금", "토"];

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <header className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <button type="button" className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-500">
            <ArrowLeft className="h-4 w-4" />
          </button>
          <h2 className="text-base font-semibold text-slate-900">2026.04</h2>
          <button type="button" className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-500">
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
        <button type="button" className="inline-flex h-9 items-center gap-1.5 rounded-md bg-slate-900 px-3 text-sm font-semibold text-white">
          <Plus className="h-4 w-4" />
          일정 추가
        </button>
      </header>

      <div className="grid grid-cols-7 border border-slate-200 text-center text-xs font-semibold text-slate-500">
        {weekLabels.map((label) => (
          <div key={label} className="border-r border-slate-200 bg-slate-50 py-2 last:border-r-0">
            {label}
          </div>
        ))}
        {blanks.map((_, index) => (
          <div key={`blank-${index}`} className="min-h-[104px] border-r border-t border-slate-200 bg-slate-50 last:border-r-0" />
        ))}
        {days.map((day) => {
          const events = calendarEvents[day] ?? [];
          return (
            <div key={day} className="group relative min-h-[104px] border-r border-t border-slate-200 bg-white p-2 text-left last:border-r-0 hover:bg-slate-50">
              <span className="text-xs font-semibold tabular-nums text-slate-600">{day}</span>
              <div className="mt-4 flex flex-wrap gap-1">
                {events.map((event) => (
                  <span key={event.label} className={`h-2 w-2 rounded-full ${event.tone}`} />
                ))}
              </div>
              {events.length ? (
                <div className="pointer-events-none absolute left-2 top-9 z-30 w-48 rounded-lg border border-slate-200 bg-white p-3 text-left opacity-0 shadow-xl transition group-hover:opacity-100">
                  {events.map((event) => (
                    <p key={event.label} className="flex items-center gap-2 text-xs text-slate-700">
                      <span className={`h-2 w-2 rounded-full ${event.tone}`} />
                      {event.label}
                    </p>
                  ))}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function Heatmap({ rows, columns }: { rows: string[]; columns: string[] }) {
  return (
    <div className="space-y-2">
      {rows.map((row, rowIndex) => (
        <div key={row} className="grid grid-cols-[70px_repeat(5,minmax(0,1fr))] items-center gap-1">
          <span className="text-xs text-slate-500">{row}</span>
          {columns.map((column, colIndex) => {
            const active = (rowIndex + colIndex) % 4 === 1 || (rowIndex === 0 && colIndex === 1);
            return (
              <span
                key={`${row}-${column}`}
                title={`${column} ${row}`}
                className={`h-7 rounded ${active ? "bg-[#22C55E]" : "bg-slate-100"}`}
                style={{ opacity: active ? 0.45 + ((rowIndex + colIndex) % 3) * 0.18 : 1 }}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}

function StackedStatusBar() {
  return (
    <div>
      <div className="flex h-4 overflow-hidden rounded-full bg-slate-100">
        {statusDistribution.map((item) => (
          <span
            key={item.label}
            className="h-full"
            style={{ width: `${(item.value / totalStatus) * 100}%`, backgroundColor: item.color }}
          />
        ))}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        {statusDistribution.map((item) => (
          <div key={item.label} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs">
            <span className="flex items-center gap-2 text-slate-500">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
              {item.label}
            </span>
            <span className="font-semibold text-slate-900">{item.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function WidgetCatalog() {
  const recentInquiries = useMemo(
    () => [...initialInquiries].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 2),
    [],
  );

  return (
    <section>
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">팀 검토용 전체 카드</h2>
          <p className="mt-1 text-sm text-slate-500">장기요양급여 제공기록지 기반 후보 위젯 카탈로그입니다.</p>
        </div>
        <span className="text-xs text-slate-400">data-widget-id 기준으로 선별 가능</span>
      </div>

      <div className="grid grid-cols-12 gap-5">
        <DashboardCard id="recipient-profile" title="수급자 프로필" span="col-span-4">
          <dl className="grid gap-3 text-sm">
            {[
              ["수급자명", "고길동"],
              ["생년월일", "1930.01.01"],
              ["등급", "1등급"],
              ["인정번호", "L1111111111"],
              ["침실", "소망방"],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-3">
                <dt className="text-slate-500">{label}</dt>
                <dd className="font-semibold text-slate-900">{value}</dd>
              </div>
            ))}
          </dl>
        </DashboardCard>

        <DashboardCard id="recipient-state" title="수급자 상태" span="col-span-4">
          <div className="grid grid-cols-2 gap-2">
            {[
              ["신체상태", "미선택", ShieldCheck],
              ["질환", "치매", HeartPulse],
              ["기저귀", "사용", CheckCircle2],
              ["욕창", "없음", AlertTriangle],
            ].map(([label, value, Icon]) => (
              <div key={label as string} className="rounded-lg bg-slate-50 p-3">
                <Icon className="h-4 w-4 text-[#22C55E]" />
                <p className="mt-2 text-xs text-slate-500">{label as string}</p>
                <p className="text-sm font-semibold text-slate-900">{value as string}</p>
              </div>
            ))}
          </div>
        </DashboardCard>

        <DashboardCard id="record-period" title="기록 기간" span="col-span-4">
          <p className="text-3xl font-bold tabular-nums text-slate-900">5일</p>
          <p className="mt-2 text-sm text-slate-500">2026.04.01 수 - 2026.04.05 일</p>
          <div className="mt-6 h-3 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full w-[80%] rounded-full bg-[#22C55E]" />
          </div>
          <p className="mt-2 text-xs text-slate-400">기록 진행률 80%</p>
        </DashboardCard>

        <DashboardCard id="physical-activity-heatmap" title="신체활동지원 히트맵" span="col-span-6">
          <Heatmap rows={["세면", "이동", "체위", "산책"]} columns={["04/01", "04/02", "04/03", "04/04", "04/05"]} />
        </DashboardCard>

        <DashboardCard id="meal-pattern-line" title="식사 패턴 변화" span="col-span-6">
          <ResponsiveContainer width="100%" height={190}>
            <LineChart data={mealPatternData} margin={{ left: -18, right: 8, top: 8 }}>
              <CartesianGrid stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 12, fill: "#64748B" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: "#94A3B8" }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(value, _name, item) => [item.payload.label, "식사 형태"]} />
              <Line dataKey="value" stroke="#22C55E" strokeWidth={3} dot={{ r: 4, fill: "#22C55E" }} />
            </LineChart>
          </ResponsiveContainer>
        </DashboardCard>

        <DashboardCard id="meal-amount-donut" title="식사량 도넛" span="col-span-3">
          <MiniDonut data={mealAmountData} />
        </DashboardCard>

        <DashboardCard id="toilet-walk-timeline" title="체위·화장실·산책 타임라인" span="col-span-3">
          <div className="space-y-3 text-sm">
            {["체위변경 없음", "화장실 기록 없음", "산책/외출 없음"].map((item) => (
              <div key={item} className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-slate-600">
                <Clock className="h-4 w-4 text-slate-400" />
                {item}
              </div>
            ))}
          </div>
        </DashboardCard>

        <DashboardCard id="vitals-line" title="혈압·체온 라인" span="col-span-6">
          <ResponsiveContainer width="100%" height={190}>
            <LineChart data={vitalsData} margin={{ left: -18, right: 8, top: 8 }}>
              <CartesianGrid stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 12, fill: "#64748B" }} axisLine={false} tickLine={false} />
              <YAxis yAxisId="temp" domain={[35.5, 38]} tick={{ fontSize: 12, fill: "#94A3B8" }} axisLine={false} tickLine={false} />
              <YAxis yAxisId="bp" orientation="right" domain={[100, 150]} hide />
              <Tooltip />
              <Line yAxisId="temp" dataKey="temp" name="체온" stroke="#22C55E" strokeWidth={3} dot={false} />
              <Line yAxisId="bp" dataKey="bp" name="혈압" stroke="#256FC1" strokeWidth={3} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </DashboardCard>

        <DashboardCard id="care-service-bars" title="건강·간호·응급 횟수" span="col-span-4">
          <ResponsiveContainer width="100%" height={170}>
            <BarChart data={serviceData} margin={{ left: -24, right: 8 }}>
              <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#64748B" }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#94A3B8" }} axisLine={false} tickLine={false} />
              <Bar dataKey="count" fill="#22C55E" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </DashboardCard>

        <DashboardCard id="rehab-progress" title="기능회복훈련 진행률" span="col-span-4">
          {[
            ["물리치료", 20],
            ["인지훈련", 0],
            ["신체기능", 40],
          ].map(([label, value]) => (
            <div key={label as string} className="mb-4 last:mb-0">
              <div className="mb-1 flex justify-between text-xs text-slate-500">
                <span>{label as string}</span>
                <span>{value as number}%</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-[#22C55E]" style={{ width: `${value}%` }} />
              </div>
            </div>
          ))}
        </DashboardCard>

        <DashboardCard id="bedsore-emergency-alert" title="욕창·응급 발생 알림" span="col-span-4">
          <div className="rounded-lg bg-green-50 p-4 text-sm text-green-700">
            <p className="font-semibold">현재 위험 알림 없음</p>
            <p className="mt-1 text-green-600">욕창 없음, 응급서비스 기록 없음</p>
          </div>
        </DashboardCard>

        <DashboardCard id="cognitive-rate-donut" title="인지관리 수행률" span="col-span-3">
          <MiniDonut data={cognitiveData} />
        </DashboardCard>

        <DashboardCard id="communication-heatmap" title="의사소통 도움 빈도" span="col-span-3">
          <Heatmap rows={["도움"]} columns={["04/01", "04/02", "04/03", "04/04", "04/05"]} />
        </DashboardCard>

        <DashboardCard id="author-distribution" title="작성자별 기록 분포" span="col-span-6">
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={authorData} margin={{ left: -20, right: 8 }}>
              <CartesianGrid stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#64748B" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: "#94A3B8" }} axisLine={false} tickLine={false} />
              <Bar dataKey="count" fill="#256FC1" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </DashboardCard>

        <DashboardCard id="admission-outing-events" title="입퇴소·외출·외박 이벤트" span="col-span-4">
          <div className="space-y-3 text-sm text-slate-500">
            {["입퇴소 기록 없음", "외출 기록 없음", "외박 기록 없음"].map((item) => (
              <p key={item} className="rounded-lg bg-slate-50 px-3 py-2">{item}</p>
            ))}
          </div>
        </DashboardCard>

        <DashboardCard id="special-note-highlight" title="특이사항 하이라이트" span="col-span-4">
          <div className="rounded-xl bg-orange-50 p-4 text-orange-800">
            <p className="text-sm font-semibold">온열치료를 통해 상태 호전</p>
            <p className="mt-2 text-xs leading-relaxed text-orange-700">기능회복훈련 영역에서 보호자 안내 또는 관리자 검토 후보로 표시합니다.</p>
          </div>
        </DashboardCard>

        <DashboardCard id="ai-summary" title="AI 요약" span="col-span-4">
          <ul className="space-y-2 text-sm text-slate-700">
            {["활동 적은 날 다수", "식사 패턴 변화 있음", "치료 후 상태 개선됨"].map((item) => (
              <li key={item} className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#22C55E]" />
                {item}
              </li>
            ))}
          </ul>
        </DashboardCard>

        <DashboardCard id="guardian-message-preview" title="보호자 메시지 미리보기" span="col-span-6">
          <div className="rounded-xl bg-[#FFF6D7] p-4">
            <div className="rounded-xl bg-white p-4">
              <p className="text-sm font-semibold text-slate-900">오늘 상태: 안정적</p>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                식사는 정상적으로 섭취하셨고, 일부 활동은 도움을 받아 진행했습니다. 특이사항은 없습니다.
              </p>
            </div>
          </div>
        </DashboardCard>

        <DashboardCard id="admin-review-checklist" title="관리자 검토 체크리스트" span="col-span-6">
          <div className="grid gap-2 sm:grid-cols-2">
            {["04/02 활동 집중 발생", "식사 타입 변화 확인", "치료 반응 긍정적", "보호자 노출 문구 확인"].map((item) => (
              <label key={item} className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">
                <span className="flex h-4 w-4 items-center justify-center rounded border border-[#22C55E] bg-[#22C55E] text-white">
                  <CheckCircle2 className="h-3 w-3" />
                </span>
                {item}
              </label>
            ))}
          </div>
        </DashboardCard>

        <DashboardCard id="send-trend-7days" title="최근 7일 송신 추이" span="col-span-6">
          <ResponsiveContainer width="100%" height={190}>
            <LineChart data={sendTrendData} margin={{ left: -20, right: 8 }}>
              <CartesianGrid stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 12, fill: "#64748B" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: "#94A3B8" }} axisLine={false} tickLine={false} />
              <Tooltip />
              <Line dataKey="sent" stroke="#22C55E" strokeWidth={3} dot={{ r: 4, fill: "#22C55E" }} />
            </LineChart>
          </ResponsiveContainer>
        </DashboardCard>

        <DashboardCard id="work-status-stackbar" title="업무 상태 분포" span="col-span-6">
          <StackedStatusBar />
        </DashboardCard>

        <DashboardCard id="floor-population-bars" title="층별 인원 현황" span="col-span-6">
          <ResponsiveContainer width="100%" height={190}>
            <BarChart data={floorData} margin={{ left: -20, right: 8 }}>
              <CartesianGrid stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="floor" tick={{ fontSize: 12, fill: "#64748B" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: "#94A3B8" }} axisLine={false} tickLine={false} />
              <Bar dataKey="count" fill="#172033" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </DashboardCard>

        <DashboardCard id="normal-special-ratio" title="일반 / 특이사항 비율" span="col-span-3">
          <MiniDonut data={ratioData} />
        </DashboardCard>

        <DashboardCard id="notices-list" title="한결 공지사항" span="col-span-3" action={<Bell className="h-4 w-4 text-slate-400" />}>
          <ul className="space-y-3">
            {initialNotices.slice(0, 5).map((notice) => (
              <li key={notice.id} className="text-sm">
                <p className="flex items-center gap-2 text-slate-500">
                  <span className={`h-1.5 w-1.5 rounded-full ${categoryDotColor[notice.category]}`} />
                  {notice.category} · {notice.date}
                </p>
                <p className="mt-1 truncate font-semibold text-slate-900">{notice.title}</p>
              </li>
            ))}
          </ul>
        </DashboardCard>

        <DashboardCard id="inquiry-widget" title="1:1 문의" span="col-span-6" action={<MessageCircle className="h-4 w-4 text-slate-400" />}>
          <ul className="space-y-4">
            {recentInquiries.map((inquiry) => (
              <li key={inquiry.id} className="rounded-lg bg-slate-50 p-3">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className={`px-2 py-0.5 ${inquiryStatusStyles[inquiry.status]}`}>{inquiry.status}</span>
                  <span>{inquiry.category}</span>
                  <span className="ml-auto">{inquiry.createdAt}</span>
                </div>
                <p className="mt-2 truncate text-sm font-semibold text-slate-900">{inquiry.title}</p>
              </li>
            ))}
          </ul>
        </DashboardCard>
      </div>
    </section>
  );
}

export function DashboardHomeRedesign() {
  return (
    <div className="space-y-6">
      <HeroCards />
      <MonthlyCalendar />
      <WidgetCatalog />
    </div>
  );
}
