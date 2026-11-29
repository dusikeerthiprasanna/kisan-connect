import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight, Ban } from 'lucide-react';

interface BookingCalendarProps {
  blockedDates: string[];
  startDate: string;
  endDate: string;
  onSelectRange: (start: string, end: string) => void;
}

export const BookingCalendar: React.FC<BookingCalendarProps> = ({
  blockedDates,
  startDate,
  endDate,
  onSelectRange,
}) => {
  const { t } = useTranslation();
  const [currentMonth, setCurrentMonth] = useState(() => new Date());

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayIndex = new Date(year, month, 1).getDay();

  const monthNames = t('calendar.months', { returnObjects: true }) as string[];
  const weekdays = t('calendar.weekdays', { returnObjects: true }) as string[];

  const handlePrevMonth = () => {
    setCurrentMonth(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentMonth(new Date(year, month + 1, 1));
  };

  const handleDateClick = (dayStr: string) => {
    if (blockedDates.includes(dayStr)) return;

    if (!startDate || (startDate && endDate)) {
      onSelectRange(dayStr, '');
    } else if (startDate && !endDate) {
      if (new Date(dayStr) < new Date(startDate)) {
        onSelectRange(dayStr, '');
      } else {
        onSelectRange(startDate, dayStr);
      }
    }
  };

  const todayStr = new Date().toISOString().split('T')[0];

  return (
    <div className="bg-white dark:bg-[#171F1A] rounded-xl border border-[#E2E6E2] dark:border-[#233027] p-4 sm:p-5 shadow-xs">
      {/* Calendar Month Navigation */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-bold text-[#19261E] dark:text-[#E5ECE7]">
            {Array.isArray(monthNames) ? monthNames[month] : month + 1} {year}
          </h3>
          <p className="text-xs text-[#5C6E63] dark:text-[#95A69B]">
            {t('calendar.selectStartEnd')}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handlePrevMonth}
            className="p-2 text-[#5C6E63] hover:text-[#19261E] dark:text-[#95A69B] hover:bg-[#F4F6F4] dark:hover:bg-[#1E2922] rounded-lg transition-colors"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleNextMonth}
            className="p-2 text-[#5C6E63] hover:text-[#19261E] dark:text-[#95A69B] hover:bg-[#F4F6F4] dark:hover:bg-[#1E2922] rounded-lg transition-colors"
            aria-label="Next month"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Weekday Labels */}
      <div className="grid grid-cols-7 gap-1 text-center text-xs font-bold text-[#87998E] mb-2">
        {(Array.isArray(weekdays) ? weekdays : ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']).map(
          (wd, idx) => (
            <span key={idx}>{wd}</span>
          )
        )}
      </div>

      {/* Days Grid */}
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: firstDayIndex }).map((_, i) => (
          <div key={`empty-${i}`} className="h-10 sm:h-11" />
        ))}

        {Array.from({ length: daysInMonth }).map((_, i) => {
          const dayNum = i + 1;
          const dayStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
          const isBlocked = blockedDates.includes(dayStr);
          const isPast = dayStr < todayStr;
          const isStart = startDate === dayStr;
          const isEnd = endDate === dayStr;
          const isInRange =
            startDate && endDate && dayStr >= startDate && dayStr <= endDate;

          const isDisabled = isBlocked || isPast;

          return (
            <button
              key={dayStr}
              type="button"
              disabled={isDisabled}
              onClick={() => handleDateClick(dayStr)}
              className={`h-10 sm:h-11 rounded-lg text-xs sm:text-sm font-semibold flex flex-col items-center justify-center relative transition-all ${
                isStart || isEnd
                  ? 'bg-[#1E3A2F] text-white shadow-xs font-bold'
                  : isInRange
                  ? 'bg-[#EEF5F0] dark:bg-[#1A2E22] text-[#1E3A2F] dark:text-[#A8BEB1] font-bold border border-[#CCE0D2] dark:border-[#2B4B37]'
                  : isDisabled
                  ? 'bg-[#F4F6F4] dark:bg-[#151D18] text-[#B4BEB7] dark:text-[#445249] cursor-not-allowed line-through'
                  : 'hover:bg-[#F4F6F4] dark:hover:bg-[#1E2922] text-[#19261E] dark:text-[#E5ECE7]'
              }`}
            >
              <span>{dayNum}</span>
              {isBlocked && (
                <span className="text-[9px] text-rose-500 font-bold block leading-none">
                  {t('calendar.booked')}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-4 pt-3 border-t border-[#E2E6E2] dark:border-[#233027] flex items-center justify-between text-xs text-[#5C6E63] dark:text-[#95A69B] flex-wrap gap-2">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-[#1E3A2F]" />
          <span>{t('calendar.selectedDate')}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-[#EEF5F0] border border-[#CCE0D2]" />
          <span>{t('calendar.deploymentDuration')}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-[#E2E6E2] text-[#5C6E63] flex items-center justify-center">
            <Ban className="w-2.5 h-2.5" />
          </span>
          <span>{t('calendar.unavailableBooked')}</span>
        </div>
      </div>
    </div>
  );
};
