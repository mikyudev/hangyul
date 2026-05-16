import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Clock,
  HeartPulse,
  MoreVertical,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { categoryDotColor, initialNotices } from "../../lib/notices";

type WidgetSpan = "col-span-3" | "col-span-4" | "col-span-6" | "col-span-12";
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

function MiniDonut({
  data,
  animationKey = "static",
}: {
  data: Array<{ name: string; value: number; color: string }>;
  animationKey?: string | number;
}) {
  const total = data.reduce((sum, item) => sum + item.value, 0) || 1;
  const cx = 60;
  const cy = 60;
  const radius = 43;
  const strokeWidth = 18;
  const circumference = 2 * Math.PI * radius;
  const gapAngle = 4;
  const gapLength = (gapAngle / 360) * circumference;

  const segments = useMemo(() => {
    let cumulativeAngle = 0;
    return data.map((entry) => {
      const fraction = entry.value / total;
      const segmentAngle = fraction * 360;
      const arcLength = Math.max(0, (segmentAngle / 360) * circumference - gapLength);
      const offset = -((cumulativeAngle / 360) * circumference) - gapLength / 2;
      cumulativeAngle += segmentAngle;
      return { entry, arcLength, offset };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, total]);

  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    setDrawn(false);
    const timer = window.setTimeout(() => setDrawn(true), 60);
    return () => window.clearTimeout(timer);
  }, [animationKey]);

  const segmentDuration = 520;
  const segmentStagger = 240;

  return (
    <div className="flex h-[120px] w-full items-center justify-center">
      <svg viewBox="0 0 120 120" className="h-[120px] w-[120px]" role="img" aria-label="입소자 등급 비율">
        <g transform="rotate(-90 60 60)">
          {segments.map(({ entry, arcLength, offset }, index) => (
            <circle
              key={entry.name}
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              stroke={entry.color}
              strokeWidth={strokeWidth}
              style={{
                strokeDasharray: drawn
                  ? `${arcLength} ${circumference}`
                  : `0 ${circumference}`,
                strokeDashoffset: offset,
                transition: `stroke-dasharray ${segmentDuration}ms cubic-bezier(0.22, 1, 0.36, 1) ${index * segmentStagger}ms`,
              }}
            >
              <title>{`${entry.name} ${entry.value}`}</title>
            </circle>
          ))}
        </g>
      </svg>
    </div>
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

export function WidgetCatalog() {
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
          {initialNotices.length === 0 ? (
            <div className="flex min-h-[120px] items-center justify-center text-sm text-slate-400">
              등록된 공지사항이 없습니다.
            </div>
          ) : (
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
          )}
        </DashboardCard>

      </div>
    </section>
  );
}
