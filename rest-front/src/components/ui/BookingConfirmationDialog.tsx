import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Typography,
} from '@mui/material';

import type { BookingDateSelection } from '@/features/bookings/types/booking';

interface BookingConfirmationDialogProps {
  open: boolean;
  selection: BookingDateSelection | null;
  pricePerDay: number;
  loading: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

function parseLocalDate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);

  return new Date(year, month - 1, day);
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parseLocalDate(value));
}

function getNumberOfNights(selection: BookingDateSelection): number {
  const startDate = parseLocalDate(selection.startDate);
  const endDate = parseLocalDate(selection.endDate);

  return Math.round((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
}

function formatPrice(value: number): string {
  return new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    maximumFractionDigits: 2,
  }).format(value);
}

function getNightsLabel(value: number): string {
  const lastDigit = value % 10;
  const lastTwoDigits = value % 100;

  if (lastTwoDigits >= 11 && lastTwoDigits <= 14) {
    return 'ночей';
  }

  if (lastDigit === 1) {
    return 'ночь';
  }

  if (lastDigit >= 2 && lastDigit <= 4) {
    return 'ночи';
  }

  return 'ночей';
}

export function BookingConfirmationDialog({
  open,
  selection,
  pricePerDay,
  loading,
  onClose,
  onConfirm,
}: BookingConfirmationDialogProps) {
  if (!selection) {
    return null;
  }

  const numberOfNights = getNumberOfNights(selection);
  const totalPrice = numberOfNights * pricePerDay;

  return (
    <Dialog open={open} onClose={loading ? undefined : onClose} fullWidth maxWidth="sm">
      <DialogTitle>Подтверждение бронирования</DialogTitle>

      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <Stack spacing={0.5}>
            <Typography variant="body2" color="text.secondary">
              Дата заезда
            </Typography>

            <Typography fontWeight={600}>{formatDate(selection.startDate)}</Typography>
          </Stack>

          <Stack spacing={0.5}>
            <Typography variant="body2" color="text.secondary">
              Дата выезда
            </Typography>

            <Typography fontWeight={600}>{formatDate(selection.endDate)}</Typography>
          </Stack>

          <Stack spacing={0.5}>
            <Typography variant="body2" color="text.secondary">
              Продолжительность
            </Typography>

            <Typography fontWeight={600}>
              {numberOfNights} {getNightsLabel(numberOfNights)}
            </Typography>
          </Stack>

          <Stack spacing={0.5}>
            <Typography variant="body2" color="text.secondary">
              Стоимость за сутки
            </Typography>

            <Typography fontWeight={600}>{formatPrice(pricePerDay)}</Typography>
          </Stack>

          <Stack spacing={0.5}>
            <Typography variant="body2" color="text.secondary">
              Предварительная стоимость
            </Typography>

            <Typography variant="h5" color="primary" fontWeight={700}>
              {formatPrice(totalPrice)}
            </Typography>
          </Stack>

          <Typography variant="caption" color="text.secondary">
            После подтверждения бронирование будет создано сразу. Окончательная стоимость будет
            рассчитана сервером.
          </Typography>
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={loading}>
          Вернуться
        </Button>

        <Button variant="contained" onClick={onConfirm} disabled={loading || numberOfNights <= 0}>
          {loading ? 'Создаём бронирование...' : 'Подтвердить'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
