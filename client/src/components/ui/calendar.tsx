import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface CalendarSingleProps {
  selected?: Date;
  onSelect?: (date: Date | undefined) => void;
  mode?: "single";
  className?: string;
}

interface CalendarRangeProps {
  selected?: { from: Date | undefined; to: Date | undefined };
  onSelect?: (
    range: { from: Date | undefined; to: Date | undefined } | undefined
  ) => void;
  mode: "range";
  className?: string;
}

export function Calendar(props: CalendarSingleProps | CalendarRangeProps) {
  const { mode = "single", className = "" } = props;
  const [currentMonth, setCurrentMonth] = React.useState(new Date());

  const daysInMonth = new Date(
    currentMonth.getFullYear(),
    currentMonth.getMonth() + 1,
    0
  ).getDate();
  const firstDayOfMonth = new Date(
    currentMonth.getFullYear(),
    currentMonth.getMonth(),
    1
  ).getDay();

  const monthNames = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const goToPreviousMonth = () => {
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1)
    );
  };

  const goToNextMonth = () => {
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1)
    );
  };

  const handleDateClick = (day: number) => {
    const clickedDate = new Date(
      currentMonth.getFullYear(),
      currentMonth.getMonth(),
      day
    );

    if (mode === "single") {
      const singleProps = props as CalendarSingleProps;
      singleProps.onSelect?.(clickedDate);
    } else if (mode === "range") {
      const rangeProps = props as CalendarRangeProps;
      const currentRange = rangeProps.selected;

      if (!currentRange?.from || (currentRange.from && currentRange.to)) {
        // Start new range
        rangeProps.onSelect?.({ from: clickedDate, to: undefined });
      } else if (currentRange.from && !currentRange.to) {
        // Complete range
        if (clickedDate >= currentRange.from) {
          rangeProps.onSelect?.({ from: currentRange.from, to: clickedDate });
        } else {
          rangeProps.onSelect?.({ from: clickedDate, to: currentRange.from });
        }
      }
    }
  };

  const isDateSelected = (day: number) => {
    const date = new Date(
      currentMonth.getFullYear(),
      currentMonth.getMonth(),
      day
    );

    if (mode === "single") {
      const singleProps = props as CalendarSingleProps;
      return singleProps.selected?.toDateString() === date.toDateString();
    } else if (mode === "range") {
      const rangeProps = props as CalendarRangeProps;
      const range = rangeProps.selected;
      if (!range?.from) return false;

      if (!range.to) {
        return range.from.toDateString() === date.toDateString();
      }

      return date >= range.from && date <= range.to;
    }

    return false;
  };

  const isDateInRange = (day: number) => {
    if (mode !== "range") return false;

    const rangeProps = props as CalendarRangeProps;
    const range = rangeProps.selected;
    if (!range?.from || !range.to) return false;

    const date = new Date(
      currentMonth.getFullYear(),
      currentMonth.getMonth(),
      day
    );
    return date > range.from && date < range.to;
  };

  const renderCalendarDays = () => {
    const days = [];

    // Empty cells for days before the first day of the month
    for (let i = 0; i < firstDayOfMonth; i++) {
      days.push(<div key={`empty-${i}`} className="p-2"></div>);
    }

    // Days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const isSelected = isDateSelected(day);
      const inRange = isDateInRange(day);

      days.push(
        <button
          key={day}
          onClick={() => handleDateClick(day)}
          className={`
            p-2 text-xs font-medium rounded-md transition-all duration-150 ease-in-out
            ${
              isSelected
                ? "bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-sm hover:from-blue-600 hover:to-blue-700"
                : "hover:bg-blue-50 hover:text-blue-700 text-gray-700"
            }
            ${inRange ? "bg-blue-100 text-blue-800" : ""}
            ${
              !isSelected && !inRange
                ? "hover:border hover:border-blue-200"
                : ""
            }
          `}
        >
          {day}
        </button>
      );
    }

    return days;
  };

  return (
    <div
      className={`bg-white border border-gray-300 rounded-lg p-4 shadow-xl min-w-[320px] w-full max-w-sm ${className}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <Button
          variant="outline"
          size="sm"
          onClick={goToPreviousMonth}
          className="p-1.5 h-7 w-7 hover:bg-blue-50 border-blue-200 hover:border-blue-300 transition-colors"
        >
          <ChevronLeft className="h-4 w-4 text-blue-600" />
        </Button>

        <h2 className="text-base font-semibold text-gray-800">
          {monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}
        </h2>

        <Button
          variant="outline"
          size="sm"
          onClick={goToNextMonth}
          className="p-1.5 h-7 w-7 hover:bg-blue-50 border-blue-200 hover:border-blue-300 transition-colors"
        >
          <ChevronRight className="h-4 w-4 text-blue-600" />
        </Button>
      </div>

      {/* Day names */}
      <div className="grid grid-cols-7 gap-1 mb-2">
        {dayNames.map((dayName) => (
          <div
            key={dayName}
            className="p-1.5 text-center text-xs font-semibold text-gray-600"
          >
            {dayName.slice(0, 2)}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7 gap-1">{renderCalendarDays()}</div>

      {mode === "range" && (
        <div className="mt-3 pt-3 border-t border-gray-200">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              const rangeProps = props as CalendarRangeProps;
              rangeProps.onSelect?.({ from: undefined, to: undefined });
            }}
            className="w-full py-1.5 text-sm font-medium text-gray-600 border-gray-300 hover:bg-red-50 hover:text-red-600 hover:border-red-300 transition-colors"
          >
            Clear Selection
          </Button>
        </div>
      )}
    </div>
  );
}
