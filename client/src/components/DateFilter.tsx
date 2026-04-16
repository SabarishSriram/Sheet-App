import * as React from "react";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { CalendarIcon, X } from "lucide-react";

interface DateFilterProps {
  onDateRangeChange: (
    range: { from: Date | undefined; to: Date | undefined } | undefined
  ) => void;
  selectedRange?: { from: Date | undefined; to: Date | undefined };
}

export function DateFilter({
  onDateRangeChange,
  selectedRange,
}: DateFilterProps) {
  const [showCalendar, setShowCalendar] = React.useState(false);
  const [dateRange, setDateRange] = React.useState<{
    from: Date | undefined;
    to: Date | undefined;
  }>({
    from: selectedRange?.from,
    to: selectedRange?.to,
  });

  const formatDateRange = () => {
    const options: Intl.DateTimeFormatOptions = {
      month: "short",
      day: "numeric",
      year: "numeric",
    };

    if (!dateRange.from) return "📅 Select date range";
    if (!dateRange.to)
      return `📅 From ${dateRange.from.toLocaleDateString("en-US", options)}`;
    return `📅 ${dateRange.from.toLocaleDateString(
      "en-US",
      options
    )} - ${dateRange.to.toLocaleDateString("en-US", options)}`;
  };

  const handleRangeSelect = (
    range: { from: Date | undefined; to: Date | undefined } | undefined
  ) => {
    const newRange = range || { from: undefined, to: undefined };
    setDateRange(newRange);
    onDateRangeChange(newRange);
  };

  const clearFilter = () => {
    setDateRange({ from: undefined, to: undefined });
    onDateRangeChange(undefined);
    setShowCalendar(false);
  };

  const applyFilter = () => {
    onDateRangeChange(dateRange);
    setShowCalendar(false);
  };

  return (
    <div className="relative">
      <Button
        variant="outline"
        onClick={() => setShowCalendar(!showCalendar)}
        className="justify-start text-left font-normal min-w-[240px] h-10 px-4 border-gray-300 hover:border-blue-400 hover:bg-blue-50 transition-all duration-200"
      >
        <CalendarIcon className="mr-2 h-4 w-4 text-blue-600" />
        <span className="text-gray-700">{formatDateRange()}</span>
      </Button>

      {showCalendar && (
        <>
          {/* Invisible backdrop for click outside detection */}
          <div
            className="fixed inset-0 z-40"
            onClick={() => setShowCalendar(false)}
          />

          {/* Calendar popup with shadow only */}
          <div className="absolute top-full left-0 mt-2 z-50">
            <div
              className="bg-white rounded-lg shadow-2xl border border-gray-200 p-4 w-[340px]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-gray-800">
                  Select Date Range
                </h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowCalendar(false)}
                  className="h-6 w-6 p-0 hover:bg-gray-100 rounded-full transition-colors"
                >
                  <X className="h-4 w-4 text-gray-500" />
                </Button>
              </div>

              <Calendar
                mode="range"
                selected={dateRange}
                onSelect={handleRangeSelect}
                className="border-0 shadow-none p-0 bg-transparent"
              />

              <div className="flex gap-2 mt-4 pt-3 border-t border-gray-200">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={clearFilter}
                  className="flex-1 py-1.5 text-sm border-gray-300 hover:bg-gray-50 hover:border-gray-400 transition-colors"
                >
                  Clear
                </Button>
                <Button
                  size="sm"
                  onClick={applyFilter}
                  className="flex-1 py-1.5 text-sm bg-blue-600 hover:bg-blue-700 transition-colors"
                  disabled={!dateRange.from}
                >
                  Apply Filter
                </Button>
              </div>
            </div>
          </div>
        </>
      )}

      {(dateRange.from || dateRange.to) && (
        <Button
          variant="ghost"
          size="sm"
          onClick={clearFilter}
          className="ml-2 h-8 w-8 p-0 hover:bg-red-100"
        >
          <X className="h-4 w-4 text-red-500" />
        </Button>
      )}
    </div>
  );
}
