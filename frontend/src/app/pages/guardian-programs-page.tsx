import { Clock, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { GuardianBottomNav } from "../components/guardian-bottom-nav";
import { GuardianErrorAlert } from "../components/guardian-alert";
import { GuardianBackLink } from "../components/guardian-back-link";
import { GuardianEmptyMessage } from "../components/guardian-empty-message";
import { GuardianHeader } from "../components/guardian-header";
import { GuardianMonthNavigator } from "../components/guardian-month-navigator";
import { GuardianPageIntro } from "../components/guardian-page-intro";
import { GuardianPageMain } from "../components/guardian-page-main";
import { GuardianResidentTabs } from "../components/guardian-resident-tabs";
import { useGuardianProfile } from "../hooks/use-guardian-profile";
import {
  KOREAN_WEEKDAY_LABELS,
  formatDateKey,
  formatDateLabel,
  getMonthCalendarDays,
  getMonthValue,
} from "../lib/guardian-date-utils";
import {
  mapGuardianProgramDay,
  type GuardianProgramSchedule as ProgramSchedule,
} from "../lib/guardian-program-utils";
import type { GuardianLoadState as LoadState } from "../lib/guardian-ui-types";
import {
  getGuardianMonthlyProgram,
  isMonthlyProgramMissingError,
  listGuardianPortalResidents,
  type GuardianPortalResident,
} from "../lib/records-api";

export function GuardianProgramsPage() {
  const { guardianName } = useGuardianProfile();
  const [monthValue, setMonthValue] = useState(() => getMonthValue());
  const [residentState, setResidentState] = useState<LoadState>("idle");
  const [residents, setResidents] = useState<GuardianPortalResident[]>([]);
  const [selectedResidentId, setSelectedResidentId] = useState<number | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [schedules, setSchedules] = useState<ProgramSchedule[]>([]);
  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();
    return formatDateKey(today);
  });
  const [modalDate, setModalDate] = useState<string | null>(null);
  const selectedResident = useMemo(
    () => residents.find((resident) => resident.residentId === selectedResidentId) ?? null,
    [residents, selectedResidentId],
  );

  useEffect(() => {
    let cancelled = false;
    setResidentState("loading");
    setErrorMessage("");

    listGuardianPortalResidents()
      .then((response) => {
        if (cancelled) return;
        setResidents(response.residents);
        setSelectedResidentId(response.residents[0]?.residentId ?? null);
        setResidentState("ready");
      })
      .catch(() => {
        if (cancelled) return;
        setResidents([]);
        setSelectedResidentId(null);
        setResidentState("error");
        setErrorMessage("연결된 어르신 정보를 불러오지 못했습니다.");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (residentState === "error") {
      setLoadState("error");
      setSchedules([]);
      return;
    }

    if (residentState !== "ready") {
      setLoadState("idle");
      setSchedules([]);
      return;
    }

    if (!selectedResident) {
      setLoadState("ready");
      setSchedules([]);
      return;
    }

    let cancelled = false;
    setLoadState("loading");
    setErrorMessage("");

    getGuardianMonthlyProgram(monthValue, selectedResident.facilityId)
      .then((detail) => {
        if (cancelled) return;
        const nextSchedules = detail.rawData?.days.flatMap(mapGuardianProgramDay) ?? [];
        setSchedules(nextSchedules);
        setLoadState("ready");
      })
      .catch((error) => {
        if (cancelled) return;
        setSchedules([]);
        if (isMonthlyProgramMissingError(error)) {
          setLoadState("ready");
          return;
        }
        setLoadState("error");
        setErrorMessage("프로그램 일정을 불러오지 못했습니다.");
      });

    return () => {
      cancelled = true;
    };
  }, [monthValue, residentState, selectedResident]);

  const schedulesByDate = useMemo(() => {
    const map = new Map<string, ProgramSchedule[]>();
    schedules.forEach((schedule) => {
      const next = map.get(schedule.date) ?? [];
      next.push(schedule);
      map.set(schedule.date, next);
    });
    return map;
  }, [schedules]);

  const days = useMemo(() => getMonthCalendarDays(monthValue), [monthValue]);
  const selectedSchedules = schedulesByDate.get(selectedDate) ?? [];
  const modalSchedules = modalDate ? schedulesByDate.get(modalDate) ?? [] : [];
  const isLoading = loadState === "loading";
  const changeMonth = (nextMonth: string) => {
    setMonthValue(nextMonth);
    setSelectedDate(`${nextMonth}-01`);
  };

  return (
    <div className="min-h-[var(--app-vh)] bg-white text-[#101A2E]">
      <GuardianHeader guardianName={guardianName} active="programs" />

      <GuardianPageMain className="pb-24 md:pb-12">
        <GuardianBackLink />

        <GuardianPageIntro title="프로그램 일정" description="월별 일정을 달력으로 볼 수 있어요." />

        {loadState === "error" ? (
          <GuardianErrorAlert message={errorMessage} className="mt-5" />
        ) : null}

        {residents.length > 1 ? (
          <GuardianResidentTabs
            className="mt-4"
            residents={residents}
            selectedResidentId={selectedResidentId}
            onSelect={setSelectedResidentId}
          />
        ) : null}

        <section className="mt-6 rounded-[12px] border border-[#C6D1DE] bg-white p-3 md:p-6">
          <div className="mb-4 flex items-start justify-between gap-3 sm:items-center">
            <GuardianMonthNavigator
              monthValue={monthValue}
              description={isLoading ? "일정을 불러오는 중입니다." : `${schedules.length}개의 프로그램 일정이 있습니다.`}
              onChange={changeMonth}
            />
          </div>

          <div className="grid grid-cols-7 overflow-hidden rounded-[10px] border border-[#D8E1EC]">
            {KOREAN_WEEKDAY_LABELS.map((label) => (
              <div
                key={label}
                className={`border-b border-r border-[#D8E1EC] bg-[#F3F6FA] py-3.5 text-center text-[14px] last:border-r-0 ${
                  label === "일" ? "text-[#E04444]" : label === "토" ? "text-[#2D68D8]" : "text-[#46546A]"
                }`}
                style={{ fontWeight: 850 }}
              >
                {label}
              </div>
            ))}
            {days.map((day, index) => {
              const daySchedules = day.date ? schedulesByDate.get(day.date) ?? [] : [];
              const selected = day.date === selectedDate;
              const weekdayIndex = index % 7;
              const today = day.date === formatDateKey();
              const dayColor = today
                ? "bg-[#15803D] text-white shadow-[0_8px_18px_-12px_rgba(21,128,61,0.85)]"
                : weekdayIndex === 0
                  ? "text-[#E04444]"
                  : weekdayIndex === 6
                    ? "text-[#2D68D8]"
                    : "text-[#13233C]";
              return (
                <button
                  key={`${day.date || "empty"}-${index}`}
                  type="button"
                  disabled={!day.currentMonth}
                  onClick={() => {
                    if (!day.date) return;
                    setSelectedDate(day.date);
                    if (daySchedules.length > 0) setModalDate(day.date);
                  }}
                  className={`flex min-h-[58px] flex-col items-start border-b border-r border-[#D8E1EC] p-1.5 text-left transition sm:min-h-[92px] sm:p-3 md:min-h-[142px] md:p-4 ${
                    day.currentMonth ? "bg-white hover:bg-[#F7FAF8]" : "bg-[#F7F9FC]"
                  } ${today ? "bg-[#F0FBF5] ring-2 ring-inset ring-[#15803D]/35" : ""} ${
                    selected ? "bg-[#E9F5EF] ring-2 ring-inset ring-[#23734F]" : ""
                  }`}
                >
                  {day.currentMonth ? (
                    <>
                      <span className="flex w-full items-start justify-between gap-1">
                        <span className={`inline-flex h-7 min-w-7 items-center justify-center rounded-full px-1 text-[14px] sm:h-8 sm:min-w-8 sm:text-[16px] md:text-[18px] ${dayColor}`} style={{ fontWeight: 850 }}>
                          {day.day}
                        </span>
                        {today ? (
                          <span className="hidden rounded-full bg-[#15803D] px-2 py-0.5 text-[10px] leading-none text-white sm:inline-flex" style={{ fontWeight: 850 }}>
                            오늘
                          </span>
                        ) : null}
                      </span>
                      {daySchedules.length > 0 ? (
                        <span className="mt-auto block h-1.5 w-7 rounded-full bg-[#23734F] sm:hidden" aria-label={`일정 ${daySchedules.length}개`} />
                      ) : null}
                      <span className="mt-3 hidden w-full flex-col gap-1 sm:flex">
                        {daySchedules.map((schedule) => (
                          <span key={schedule.id} className="truncate rounded-[5px] bg-[#E2F1E8] px-1.5 py-0.5 text-[10.5px] leading-tight text-[#23734F]" style={{ fontWeight: 820 }}>
                            {schedule.title}
                          </span>
                        ))}
                      </span>
                    </>
                  ) : null}
                </button>
              );
            })}
          </div>
        </section>

        <section className="mt-5 rounded-[12px] border border-[#C6D1DE] bg-[#F8FAFC] p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[20px] text-[#13233C]" style={{ fontWeight: 900 }}>
              {formatDateLabel(selectedDate)}
            </h2>
            <span className="rounded-full bg-[#EDF5F0] px-3 py-1 text-[13px] text-[#23734F]" style={{ fontWeight: 820 }}>
              {selectedSchedules.length}개
            </span>
          </div>
          {selectedSchedules.length > 0 ? (
            <ul className="mt-4 grid gap-3 md:grid-cols-2">
              {selectedSchedules.map((schedule) => (
                <li key={schedule.id} className="rounded-[10px] border border-[#D8E1EC] bg-white p-4">
                  <p className="text-[17px] text-[#07162E]" style={{ fontWeight: 900 }}>
                    {schedule.title}
                  </p>
                  <p className="mt-2 flex items-center gap-2 text-[14px] text-[#526072]">
                    <Clock className="h-4 w-4" />
                    {schedule.time}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <GuardianEmptyMessage className="mt-4" surface="white">
              선택한 날짜에 등록된 프로그램 일정이 없습니다.
            </GuardianEmptyMessage>
          )}
        </section>
      </GuardianPageMain>

      <GuardianBottomNav active="programs" />

      {modalDate ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#06172B]/55 px-4 backdrop-blur-sm">
          <section className="w-full max-w-[520px] rounded-[16px] border border-[#D8E1EC] bg-white p-5 shadow-[0_30px_90px_-45px_rgba(0,0,0,0.58)]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[14px] text-[#23734F]" style={{ fontWeight: 850 }}>
                  프로그램 일정
                </p>
                <h2 className="mt-1 text-[24px] text-[#07162E]" style={{ fontWeight: 930 }}>
                  {formatDateLabel(modalDate)}
                </h2>
              </div>
              <button type="button" onClick={() => setModalDate(null)} className="flex h-10 w-10 items-center justify-center rounded-[8px] border border-[#D8E1EC]" aria-label="닫기">
                <X className="h-5 w-5" />
              </button>
            </div>
            <ul className="mt-5 space-y-3">
              {modalSchedules.map((schedule) => (
                <li key={schedule.id} className="rounded-[10px] border border-[#D8E1EC] bg-[#F8FAFC] p-4">
                  <p className="text-[18px] text-[#07162E]" style={{ fontWeight: 900 }}>
                    {schedule.title}
                  </p>
                  <p className="mt-2 text-[14px] text-[#526072]">{schedule.time}</p>
                  <p className="mt-1 text-[13px] text-[#66758A]">
                    {[schedule.category, schedule.groupName].filter(Boolean).join(" · ") || "상세 정보 없음"}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      ) : null}
    </div>
  );
}
