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
import { AdminCard, CardHeader } from "./ui";

const residentRatio = [
  { name: "일반 상태", value: 61, color: "#4E8061" },
  { name: "특이사항", value: 7, color: "#D58A42" },
];

const floorData = [
  { floor: "2층", count: 18 },
  { floor: "3층", count: 24 },
  { floor: "4층", count: 16 },
  { floor: "치매안심", count: 10 },
];

const sendTrend = [
  { day: "월", sent: 16 },
  { day: "화", sent: 14 },
  { day: "수", sent: 21 },
  { day: "목", sent: 17 },
  { day: "금", sent: 18 },
  { day: "토", sent: 0 },
  { day: "일", sent: 0 },
];

const statusDistribution = [
  { label: "검토 필요", value: 5, color: "#D58A42" },
  { label: "편집 필요", value: 3, color: "#7B6CD6" },
  { label: "송신 예정", value: 12, color: "#256FC1" },
  { label: "송신 완료", value: 18, color: "#4E8061" },
];

const totalStatus = statusDistribution.reduce((sum, item) => sum + item.value, 0);

export function StatusCharts() {
  return (
    <AdminCard className="p-6 lg:p-7">
      <CardHeader
        eyebrow="Care Facility Overview"
        title="입소자 현황 요약"
        action={<span className="rounded-full bg-[#EEF6FF] px-3 py-1.5 text-[13px] text-[#256FC1]">오늘 기준</span>}
      />

      <div className="mt-7 grid gap-6 xl:grid-cols-[0.85fr_1fr_1fr]">
        <div className="rounded-[26px] border border-[#E1EAF4] bg-[#FBFDFF] p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-[17px] tracking-[-0.03em] text-[#14233A]" style={{ fontWeight: 740 }}>
              일반 / 특이사항 비율
            </h3>
            <span className="text-[13px] text-[#7A8898]">총 68명</span>
          </div>
          <div className="mt-5 h-[230px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={residentRatio}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={62}
                  outerRadius={92}
                  paddingAngle={3}
                  strokeWidth={0}
                >
                  {residentRatio.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: number, name: string) => [`${value}명`, name]} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {residentRatio.map((item) => (
              <div key={item.name} className="rounded-2xl bg-white p-3 ring-1 ring-[#E1EAF4]">
                <div className="flex items-center gap-2 text-[13px] text-[#667486]">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                  {item.name}
                </div>
                <div className="mt-2 text-[24px] tracking-[-0.05em] text-[#14233A]" style={{ fontWeight: 780 }}>
                  {item.value}명
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[26px] border border-[#E1EAF4] bg-[#FBFDFF] p-5">
          <h3 className="text-[17px] tracking-[-0.03em] text-[#14233A]" style={{ fontWeight: 740 }}>
            층별 인원 현황
          </h3>
          <div className="mt-6 h-[285px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={floorData} margin={{ top: 8, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid stroke="#E7EEF6" vertical={false} />
                <XAxis dataKey="floor" axisLine={false} tickLine={false} tick={{ fill: "#667486", fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: "#8A98A8", fontSize: 12 }} />
                <Tooltip formatter={(value: number) => [`${value}명`, "입소자"]} cursor={{ fill: "#EEF6FF" }} />
                <Bar dataKey="count" radius={[10, 10, 4, 4]} fill="#256FC1" barSize={34} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-[26px] border border-[#E1EAF4] bg-[#FBFDFF] p-5">
          <h3 className="text-[17px] tracking-[-0.03em] text-[#14233A]" style={{ fontWeight: 740 }}>
            최근 7일 송신 추이
          </h3>
          <div className="mt-6 h-[190px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={sendTrend} margin={{ top: 8, right: 10, left: -24, bottom: 0 }}>
                <CartesianGrid stroke="#E7EEF6" vertical={false} />
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: "#667486", fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: "#8A98A8", fontSize: 12 }} />
                <Tooltip formatter={(value: number) => [`${value}건`, "송신"]} />
                <Line type="monotone" dataKey="sent" stroke="#4E8061" strokeWidth={3} dot={{ r: 4, fill: "#4E8061" }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-6">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[14px] text-[#14233A]" style={{ fontWeight: 700 }}>
                업무 상태 분포
              </span>
              <span className="text-[13px] text-[#7A8898]">{totalStatus}건</span>
            </div>
            <div className="flex h-3 overflow-hidden rounded-full bg-[#E7EEF6]">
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
                <div key={item.label} className="flex items-center justify-between rounded-xl bg-white px-3 py-2 text-[12px] ring-1 ring-[#E1EAF4]">
                  <span className="flex items-center gap-2 text-[#667486]">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
                    {item.label}
                  </span>
                  <span className="text-[#14233A]" style={{ fontWeight: 720 }}>{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AdminCard>
  );
}
