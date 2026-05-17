import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { getMonthButtonLabel, getMonthValue, shiftMonth } from "../lib/guardian-date-utils";

type GuardianMonthNavigatorProps = {
  monthValue: string;
  description: string;
  onChange: (monthValue: string) => void;
};

export function GuardianMonthNavigator({ monthValue, description, onChange }: GuardianMonthNavigatorProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [yearText, monthText] = monthValue.split("-");
  const selectedYear = Number(yearText);
  const selectedMonth = Number(monthText);
  const currentYear = new Date().getFullYear();
  const [pickerYear, setPickerYear] = useState(Number.isFinite(selectedYear) ? selectedYear : currentYear);

  useEffect(() => {
    if (pickerOpen) {
      setPickerYear(Number.isFinite(selectedYear) ? selectedYear : currentYear);
    }
  }, [currentYear, pickerOpen, selectedYear]);

  const years = Array.from(
    new Set([currentYear - 1, currentYear, currentYear + 1, pickerYear - 1, pickerYear, pickerYear + 1]),
  ).sort((a, b) => a - b);

  const selectMonth = (year: number, month: number) => {
    onChange(`${year}-${String(month).padStart(2, "0")}`);
    setPickerOpen(false);
  };

  return (
    <div className="relative">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onChange(shiftMonth(monthValue, -1))}
          className="flex h-10 w-10 items-center justify-center rounded-[9px] border border-[#C7D1DE] bg-white text-[#13233C] transition hover:bg-[#F3F6FA]"
          aria-label="이전 달"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => setPickerOpen((open) => !open)}
          className="flex h-10 min-w-[132px] items-center justify-center gap-2 rounded-[9px] border border-[#C7D1DE] bg-white px-4 text-[15px] text-[#07162E] shadow-[0_12px_24px_-22px_rgba(15,34,62,0.5)] transition hover:bg-[#F3F6FA]"
          style={{ fontWeight: 880 }}
          aria-expanded={pickerOpen}
        >
          {getMonthButtonLabel(monthValue)}
          <ChevronDown className={`h-4 w-4 transition ${pickerOpen ? "rotate-180" : ""}`} />
        </button>
        <button
          type="button"
          onClick={() => onChange(shiftMonth(monthValue, 1))}
          className="flex h-10 w-10 items-center justify-center rounded-[9px] border border-[#C7D1DE] bg-white text-[#13233C] transition hover:bg-[#F3F6FA]"
          aria-label="다음 달"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
      <p className="mt-2 text-[14px] text-[#66758A]">{description}</p>

      {pickerOpen ? (
        <div className="absolute left-0 top-[calc(100%+10px)] z-20 w-[308px] rounded-[12px] border border-[#C7D1DE] bg-white p-4 shadow-[0_24px_54px_-34px_rgba(15,34,62,0.45)]">
          <div className="flex items-center justify-between gap-2">
            {years.map((year) => (
              <button
                key={year}
                type="button"
                onClick={() => setPickerYear(year)}
                className={`h-9 rounded-[8px] px-3 text-[14px] ${
                  year === pickerYear ? "bg-[#071D36] text-white" : "bg-[#F3F6FA] text-[#344054]"
                }`}
                style={{ fontWeight: 820 }}
              >
                {year}
              </button>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-4 gap-2">
            {Array.from({ length: 12 }, (_, index) => index + 1).map((month) => {
              const value = `${pickerYear}-${String(month).padStart(2, "0")}`;
              const selected = pickerYear === selectedYear && month === selectedMonth;
              const current = value === getMonthValue();
              return (
                <button
                  key={month}
                  type="button"
                  onClick={() => selectMonth(pickerYear, month)}
                  className={`h-10 rounded-[8px] border text-[14px] ${
                    selected
                      ? "border-[#23734F] bg-[#23734F] text-white"
                      : current
                        ? "border-[#BFDCC8] bg-[#EDF7F1] text-[#23734F]"
                        : "border-[#E1E7EF] bg-white text-[#344054] hover:border-[#23734F]"
                  }`}
                  style={{ fontWeight: 820 }}
                >
                  {current ? "이번 달" : `${month}월`}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
