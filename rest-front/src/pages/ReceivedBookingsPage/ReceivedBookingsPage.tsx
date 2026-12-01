import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Pagination,
  Stack,
  Typography,
} from '@mui/material';

import ArrowBackOutlinedIcon from '@mui/icons-material/ArrowBackOutlined';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import HomeWorkOutlinedIcon from '@mui/icons-material/HomeWorkOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';

import { PageContainer } from '@/components/common/PageContainer';

import { bookingService } from '@/features/bookings/services/bookingService';

import type { BookingResponse, BookingPageResponse } from '@/features/bookings/types/booking';

import { getApiErrorMessage } from '@/utils/getApiErrorMessage';

const PAGE_SIZE = 10;

function formatDate(date: string): string {
  return new Intl.DateTimeFormat('ru-RU').format(new Date(`${date}T00:00:00`));
}

function formatDateTime(date: string): string {
  return new Intl.DateTimeFormat('ru-RU', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(date));
}

function formatPrice(price: number): string {
  return `${new Intl.NumberFormat('ru-RU').format(price)} ₽`;
}

function getBookingStatusLabel(status: BookingResponse['status']): string {
  return status === 'ACTIVE' ? 'Активно' : 'Отменено';
}

function getBookingStatusColor(status: BookingResponse['status']): 'success' | 'default' {
  return status === 'ACTIVE' ? 'success' : 'default';
}

export function ReceivedBookingsPage() {
  const navigate = useNavigate();

  const [bookings, setBookings] = useState<BookingResponse[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadBookings = useCallback(async (pageNumber: number) => {
    setLoading(true);
    setError('');

    try {
      const result: BookingPageResponse = await bookingService.getReceivedBookings(
        pageNumber,
        PAGE_SIZE,
      );

      setBookings(result.content);
      setPage(result.number);
      setTotalPages(result.totalPages);
      setTotalElements(result.totalElements);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Не удалось загрузить полученные бронирования.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBookings(0);
  }, [loadBookings]);

  function handlePageChange(_event: React.ChangeEvent<unknown>, value: number) {
    void loadBookings(value - 1);
  }

  return (
    <PageContainer>
      <Stack spacing={3}>
        <Box>
          <Button
            startIcon={<ArrowBackOutlinedIcon />}
            onClick={() => navigate('/account')}
            sx={{ mb: 2 }}
          >
            Личный кабинет
          </Button>

          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            alignItems={{ xs: 'flex-start', sm: 'center' }}
            justifyContent="space-between"
            spacing={2}
          >
            <Box>
              <Typography variant="h4" fontWeight={700}>
                Полученные бронирования
              </Typography>

              <Typography color="text.secondary" sx={{ mt: 1 }}>
                Бронирования пользователей по вашим объявлениям.
              </Typography>
            </Box>

            {!loading && (
              <Chip label={`Всего: ${totalElements}`} color="primary" variant="outlined" />
            )}
          </Stack>
        </Box>

        {error && (
          <Alert
            severity="error"
            action={
              <Button color="inherit" size="small" onClick={() => loadBookings(page)}>
                Повторить
              </Button>
            }
          >
            {error}
          </Alert>
        )}

        {loading ? (
          <Stack alignItems="center" sx={{ py: 6 }}>
            <CircularProgress />
          </Stack>
        ) : bookings.length === 0 ? (
          <Alert severity="info">Пока никто не забронировал ваши объявления.</Alert>
        ) : (
          <Stack spacing={2}>
            {bookings.map((booking) => (
              <Card
                key={booking.id}
                variant="outlined"
                sx={{
                  borderRadius: 2,
                }}
              >
                <CardContent>
                  <Stack
                    direction={{ xs: 'column', md: 'row' }}
                    alignItems={{ xs: 'stretch', md: 'flex-start' }}
                    justifyContent="space-between"
                    spacing={3}
                  >
                    <Stack spacing={2} sx={{ flex: 1 }}>
                      <Box>
                        <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
                          <HomeWorkOutlinedIcon color="primary" fontSize="small" />

                          <Typography variant="h6" fontWeight={600}>
                            {booking.propertyTitle}
                          </Typography>
                        </Stack>

                        <Button
                          size="small"
                          onClick={() => navigate(`/properties/${booking.propertyId}`)}
                          sx={{ px: 0 }}
                        >
                          Открыть объявление
                        </Button>
                      </Box>

                      <Box>
                        <Stack direction="row" alignItems="center" spacing={1}>
                          <PersonOutlineOutlinedIcon color="action" fontSize="small" />

                          <Typography fontWeight={600}>
                            Арендатор: {booking.renterUsername}
                          </Typography>
                        </Stack>

                        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                          ID арендатора: {booking.renterId}
                        </Typography>
                      </Box>

                      <Box>
                        <Stack direction="row" alignItems="center" spacing={1}>
                          <CalendarMonthOutlinedIcon color="action" fontSize="small" />

                          <Typography variant="body2">Период проживания</Typography>
                        </Stack>

                        <Typography sx={{ mt: 0.5 }}>
                          {formatDate(booking.startDate)}
                          {' — '}
                          {formatDate(booking.endDate)}
                        </Typography>
                      </Box>
                    </Stack>

                    <Stack spacing={1} alignItems={{ xs: 'flex-start', md: 'flex-end' }}>
                      <Chip
                        label={getBookingStatusLabel(booking.status)}
                        color={getBookingStatusColor(booking.status)}
                        size="small"
                      />

                      <Typography variant="h6" fontWeight={700}>
                        {formatPrice(booking.totalPrice)}
                      </Typography>

                      <Typography variant="caption" color="text.secondary">
                        Дата бронирования:
                      </Typography>

                      <Typography variant="body2" color="text.secondary">
                        {formatDateTime(booking.createdAt)}
                      </Typography>
                    </Stack>
                  </Stack>
                </CardContent>
              </Card>
            ))}

            {totalPages > 1 && (
              <Box display="flex" justifyContent="center" sx={{ pt: 2 }}>
                <Pagination
                  count={totalPages}
                  page={page + 1}
                  onChange={handlePageChange}
                  color="primary"
                />
              </Box>
            )}
          </Stack>
        )}
      </Stack>
    </PageContainer>
  );
}
