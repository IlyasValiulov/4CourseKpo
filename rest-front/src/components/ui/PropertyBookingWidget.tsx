import { useState } from 'react';
import { Alert, Button, Paper, Stack, Typography } from '@mui/material';

import BookingCalendar from '@/components/ui/BookingCalendar';
import { BookingConfirmationDialog } from '@/components/ui/BookingConfirmationDialog';

import { bookingService } from '@/features/bookings/services/bookingService';

import type { BookingDateSelection } from '@/features/bookings/types/booking';

import { getApiErrorMessage } from '@/utils/getApiErrorMessage';

interface PropertyBookingWidgetProps {
  propertyId: number;
  pricePerDay: number;
  ownerId: number;
  currentUserId: number | null;
  isAuthenticated: boolean;
}

function formatPrice(value: number): string {
  return new Intl.NumberFormat('ru-RU', {
    maximumFractionDigits: 2,
  }).format(value);
}

export function PropertyBookingWidget({
  propertyId,
  pricePerDay,
  ownerId,
  currentUserId,
  isAuthenticated,
}: PropertyBookingWidgetProps) {
  const [selection, setSelection] = useState<BookingDateSelection | null>(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const [calendarVersion, setCalendarVersion] = useState(0);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const isOwner = currentUserId !== null && currentUserId === ownerId;

  const canBook = isAuthenticated && currentUserId !== null && !isOwner;

  function handleOpenDialog() {
    setError(null);
    setSuccess(null);
    setDialogOpen(true);
  }

  async function handleCreateBooking() {
    if (!selection || !canBook) {
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const booking = await bookingService.createBooking(propertyId, {
        startDate: selection.startDate,
        endDate: selection.endDate,
      });

      setDialogOpen(false);
      setSelection(null);

      setCalendarVersion((previous) => previous + 1);

      setSuccess(
        `Бронирование №${booking.id} успешно создано. ` +
          `Итоговая стоимость: ${formatPrice(booking.totalPrice)} ₽.`,
      );
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Не удалось создать бронирование.'));
    } finally {
      setLoading(false);
    }
  }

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
      <Stack spacing={3}>
        <BoxTitle />

        {!isAuthenticated && (
          <Alert severity="info">Чтобы забронировать жильё, необходимо войти в аккаунт.</Alert>
        )}

        {isOwner && (
          <Alert severity="info">Вы не можете забронировать собственное объявление.</Alert>
        )}

        {error && (
          <Alert severity="error" onClose={() => setError(null)}>
            {error}
          </Alert>
        )}

        {success && (
          <Alert severity="success" onClose={() => setSuccess(null)}>
            {success}
          </Alert>
        )}

        <BookingCalendar
          key={calendarVersion}
          propertyId={propertyId}
          onDatesChange={setSelection}
        />

        <Button
          fullWidth
          variant="contained"
          size="large"
          disabled={!selection || !canBook || loading}
          onClick={handleOpenDialog}
        >
          {selection ? 'Забронировать жильё' : 'Сначала выберите даты проживания'}
        </Button>

        <BookingConfirmationDialog
          open={dialogOpen}
          selection={selection}
          pricePerDay={pricePerDay}
          loading={loading}
          onClose={() => setDialogOpen(false)}
          onConfirm={handleCreateBooking}
        />
      </Stack>
    </Paper>
  );
}

function BoxTitle() {
  return (
    <Stack spacing={0.5}>
      <Typography variant="h6" fontWeight={600}>
        Бронирование жилья
      </Typography>

      <Typography variant="body2" color="text.secondary">
        Выберите свободные даты проживания.
      </Typography>
    </Stack>
  );
}
