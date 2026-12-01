import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Box, Paper, Stack, Typography } from '@mui/material';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import type { DatesSetArg, EventInput } from '@fullcalendar/core';

import { bookingService } from '@/features/bookings/services/bookingService';
import type { BookedDateRange, BookingDateSelection } from '@/features/bookings/types/booking';
import { getApiErrorMessage } from '@/utils/getApiErrorMessage';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import interactionPlugin from '@fullcalendar/interaction';

interface BookingCalendarProps {
  propertyId: number;
  onDatesChange: (selection: BookingDateSelection | null) => void;
}

interface VisibleDateRange {
  fromDate: string;
  toDate: string;
}

const formatDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};

const formatDisplayDate = (date: string): string => {
  if (!date) {
    return '';
  }

  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(`${date}T00:00:00`));
};

const isDateRangeOverlapping = (
  startDate: string,
  endDate: string,
  bookedRanges: BookedDateRange[],
): boolean => {
  return bookedRanges.some((range) => startDate < range.endDate && endDate > range.startDate);
};

const BookingCalendar = ({ propertyId, onDatesChange }: BookingCalendarProps) => {
  const [bookedRanges, setBookedRanges] = useState<BookedDateRange[]>([]);
  const [visibleRange, setVisibleRange] = useState<VisibleDateRange | null>(null);
  const [startDate, setStartDate] = useState<string | null>(null);
  const [endDate, setEndDate] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectionError, setSelectionError] = useState<string | null>(null);

  const loadBookedDates = useCallback(async () => {
    if (!visibleRange) {
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const dates = await bookingService.getBookedDates({
        propertyId,
        fromDate: visibleRange.fromDate,
        toDate: visibleRange.toDate,
      });

      setBookedRanges(dates);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
      setBookedRanges([]);
    } finally {
      setIsLoading(false);
    }
  }, [propertyId, visibleRange]);

  useEffect(() => {
    void loadBookedDates();
  }, [loadBookedDates]);

  useEffect(() => {
    if (startDate && endDate) {
      onDatesChange({
        startDate,
        endDate,
      });
      return;
    }

    onDatesChange(null);
  }, [startDate, endDate, onDatesChange]);

  const handleDatesSet = useCallback((info: DatesSetArg) => {
    setVisibleRange({
      fromDate: formatDate(info.start),
      toDate: formatDate(info.end),
    });
  }, []);

  const handleDateClick = useCallback(
    (info: { dateStr: string }) => {
      const clickedDate = info.dateStr;
      const today = formatDate(new Date());

      if (clickedDate < today) {
        setSelectionError('Нельзя выбрать прошедшую дату.');
        return;
      }

      if (!startDate || endDate) {
        setStartDate(clickedDate);
        setEndDate(null);
        setSelectionError(null);
        return;
      }

      if (clickedDate <= startDate) {
        setStartDate(clickedDate);
        setEndDate(null);
        setSelectionError(null);
        return;
      }

      if (isDateRangeOverlapping(startDate, clickedDate, bookedRanges)) {
        setSelectionError('Выбранный период пересекается с уже забронированными датами.');
        return;
      }

      setEndDate(clickedDate);
      setSelectionError(null);
    },
    [bookedRanges, endDate, startDate],
  );

  const events = useMemo<EventInput[]>(() => {
    const bookedEvents: EventInput[] = bookedRanges.map((range) => ({
      start: range.startDate,
      end: range.endDate,
      display: 'background',
      backgroundColor: '#ffcdd2',
      overlap: false,
      title: 'Занято',
    }));

    if (!startDate) {
      return bookedEvents;
    }

    const selectionEvents: EventInput[] = [
      {
        start: startDate,
        end: endDate ?? startDate,
        display: 'background',
        backgroundColor: '#bbdefb',
        overlap: false,
        title: 'Выбранный период',
      },
    ];

    if (endDate) {
      selectionEvents[0].end = endDate;
    }

    return [...bookedEvents, ...selectionEvents];
  }, [bookedRanges, endDate, startDate]);

  const handleResetSelection = useCallback(() => {
    setStartDate(null);
    setEndDate(null);
    setSelectionError(null);
  }, []);

  return (
    <Paper
      elevation={0}
      sx={{
        p: 3,
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 2,
      }}
    >
      <Stack spacing={2}>
        <Box>
          <Typography variant="h6" fontWeight={600}>
            Выберите даты проживания
          </Typography>

          <Typography variant="body2" color="text.secondary">
            Сначала выберите дату заезда, затем дату выезда.
          </Typography>
        </Box>

        {error && <Alert severity="error">{error}</Alert>}

        {selectionError && <Alert severity="warning">{selectionError}</Alert>}

        {isLoading && <LoadingIndicator />}

        <Box
          sx={{
            '& .fc': {
              fontFamily: 'inherit',
            },
            '& .fc-toolbar-title': {
              fontSize: '1.1rem',
              fontWeight: 600,
            },
            '& .fc-button': {
              backgroundColor: '#2196F3',
              borderColor: '#2196F3',
              textTransform: 'none',
            },
            '& .fc-button:hover': {
              backgroundColor: '#1976D2',
              borderColor: '#1976D2',
            },
            '& .fc-daygrid-day': {
              cursor: 'pointer',
            },
            '& .fc-daygrid-day-number': {
              color: '#333333',
              textDecoration: 'none',
            },
            '& .fc-day-today': {
              backgroundColor: '#EAF5FF !important',
            },
            '& .fc-bg-event': {
              opacity: 0.85,
            },
          }}
        >
          <FullCalendar
            plugins={[dayGridPlugin, interactionPlugin]}
            initialView="dayGridMonth"
            locale="ru"
            firstDay={1}
            height="auto"
            headerToolbar={{
              left: 'prev,next today',
              center: 'title',
              right: '',
            }}
            buttonText={{
              today: 'Сегодня',
            }}
            events={events}
            datesSet={handleDatesSet}
            dateClick={handleDateClick}
            fixedWeekCount={false}
            showNonCurrentDates
          />
        </Box>

        <Stack spacing={1}>
          <Stack direction="row" spacing={1} alignItems="center">
            <Box
              sx={{
                width: 14,
                height: 14,
                borderRadius: 0.5,
                backgroundColor: '#ffcdd2',
              }}
            />
            <Typography variant="body2" color="text.secondary">
              Занятые даты
            </Typography>
          </Stack>

          <Stack direction="row" spacing={1} alignItems="center">
            <Box
              sx={{
                width: 14,
                height: 14,
                borderRadius: 0.5,
                backgroundColor: '#bbdefb',
              }}
            />
            <Typography variant="body2" color="text.secondary">
              Выбранный период
            </Typography>
          </Stack>
        </Stack>

        <Box
          sx={{
            p: 2,
            borderRadius: 1,
            backgroundColor: '#EAF5FF',
          }}
        >
          <Typography variant="subtitle2" fontWeight={600}>
            Выбранные даты
          </Typography>

          <Typography variant="body2">
            Заезд: {startDate ? formatDisplayDate(startDate) : 'не выбрана'}
          </Typography>

          <Typography variant="body2">
            Выезд: {endDate ? formatDisplayDate(endDate) : 'не выбрана'}
          </Typography>

          {startDate && !endDate && (
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
              Теперь выберите дату выезда.
            </Typography>
          )}
        </Box>

        {(startDate || endDate) && (
          <Box>
            <Typography
              component="button"
              onClick={handleResetSelection}
              sx={{
                border: 0,
                p: 0,
                background: 'none',
                color: 'primary.main',
                cursor: 'pointer',
                textDecoration: 'underline',
                font: 'inherit',
              }}
            >
              Сбросить выбранные даты
            </Typography>
          </Box>
        )}
      </Stack>
    </Paper>
  );
};

export default BookingCalendar;
