import { useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { BULAN_OPTIONS } from '@/lib/constants';
import { cn } from '@/lib/utils';

export interface MonthRange {
  from: Date;
  to?: Date;
}

interface MonthRangePickerProps {
  value: MonthRange;
  onChange: (range: MonthRange) => void;
}

const WEEKDAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const FIRST_YEAR = 1900;

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function addThreeMonths(date: Date) {
  const targetMonth = new Date(date.getFullYear(), date.getMonth() + 3, 1);
  const lastDayOfTargetMonth = new Date(
    targetMonth.getFullYear(),
    targetMonth.getMonth() + 1,
    0
  ).getDate();

  return new Date(
    targetMonth.getFullYear(),
    targetMonth.getMonth(),
    Math.min(date.getDate(), lastDayOfTargetMonth)
  );
}

function formatDate(date: Date) {
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function MonthRangePicker({ value, onChange }: MonthRangePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState(() => startOfMonth(value.from));
  const [currentYear] = useState(() => new Date().getFullYear());
  const years = useMemo(
    () =>
      Array.from(
        { length: Math.max(currentYear + 5 - FIRST_YEAR + 1, 1) },
        (_, index) => String(FIRST_YEAR + index)
      ),
    [currentYear]
  );
  const calendarDays = useMemo(() => {
    const firstDay = startOfMonth(visibleMonth);
    const mondayOffset = (firstDay.getDay() + 6) % 7;
    const gridStart = new Date(
      firstDay.getFullYear(),
      firstDay.getMonth(),
      firstDay.getDate() - mondayOffset
    );

    return Array.from(
      { length: 42 },
      (_, index) =>
        new Date(
          gridStart.getFullYear(),
          gridStart.getMonth(),
          gridStart.getDate() + index
        )
    );
  }, [visibleMonth]);

  const rangeLabel = value.to
    ? `${formatDate(value.from)} – ${formatDate(value.to)}`
    : `${formatDate(value.from)} – pilih tanggal akhir`;
  const maxRangeEnd = value.to ? undefined : addThreeMonths(value.from);

  const changeVisibleMonth = (month: number, year = visibleMonth.getFullYear()) => {
    setVisibleMonth(new Date(year, month, 1));
  };

  const handleSelectDate = (date: Date) => {
    if (!value.to && date > addThreeMonths(value.from)) return;

    if (value.to || date < value.from) {
      onChange({ from: date });
      return;
    }

    onChange({
      from: value.from,
      to: date,
    });
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          aria-label="Pilih rentang bulan laporan"
          className="w-full justify-start text-left font-normal"
        >
          <CalendarDays className="mr-2 h-4 w-4 shrink-0" />
          <span className="truncate">{rangeLabel}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-3">
        <div className="flex items-center justify-between gap-2 pb-3">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Bulan sebelumnya"
            onClick={() =>
              setVisibleMonth(
                new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() - 1, 1)
              )
            }
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div className="flex min-w-0 flex-1 gap-2">
            <Select
              value={String(visibleMonth.getMonth() + 1)}
              onValueChange={(month) =>
                changeVisibleMonth(Number(month) - 1)
              }
            >
              <SelectTrigger aria-label="Pilih bulan" className="h-9 min-w-0 flex-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="z-[10000]">
                {BULAN_OPTIONS.map((month) => (
                  <SelectItem key={month.value} value={month.value}>
                    {month.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={String(visibleMonth.getFullYear())}
              onValueChange={(year) =>
                changeVisibleMonth(visibleMonth.getMonth(), Number(year))
              }
            >
              <SelectTrigger aria-label="Pilih tahun" className="h-9 w-24 shrink-0">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="z-[10000]">
                {years.map((year) => (
                  <SelectItem key={year} value={year}>
                    {year}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Bulan berikutnya"
            onClick={() =>
              setVisibleMonth(
                new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 1)
              )
            }
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center">
          {WEEKDAYS.map((day) => (
            <span
              key={day}
              className="flex h-9 w-9 items-center justify-center text-xs font-medium text-foreground"
            >
              {day}
            </span>
          ))}
          {calendarDays.map((date) => {
            const isCurrentMonth = date.getMonth() === visibleMonth.getMonth();
            const isStart = date.getTime() === value.from.getTime();
            const isEnd =
              value.to !== undefined && date.getTime() === value.to.getTime();
            const isInRange =
              value.to !== undefined &&
              date >= value.from &&
              date <= value.to;
            const isRangeEndpoint = isStart || isEnd;
            const isBeyondRangeLimit =
              maxRangeEnd !== undefined && date > maxRangeEnd;

            return (
              <Button
                key={date.toISOString()}
                type="button"
                variant={isRangeEndpoint ? 'default' : 'ghost'}
                size="icon"
                aria-label={date.toLocaleDateString('id-ID', {
                  dateStyle: 'full',
                })}
                aria-pressed={isRangeEndpoint}
                disabled={!isCurrentMonth || isBeyondRangeLimit}
                onClick={() => handleSelectDate(date)}
                className={cn(
                  'h-9 w-9 p-0 text-sm',
                  isInRange && !isRangeEndpoint && 'rounded-none bg-primary/10 text-primary',
                  !isCurrentMonth && 'invisible'
                )}
              >
                {date.getDate()}
              </Button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
