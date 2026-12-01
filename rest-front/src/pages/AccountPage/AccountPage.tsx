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
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  Pagination,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';

import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import HomeWorkOutlinedIcon from '@mui/icons-material/HomeWorkOutlined';
import EventOutlinedIcon from '@mui/icons-material/EventOutlined';

import { useAppDispatch } from '@/app/store/hooks';
import { PageContainer } from '@/components/common/PageContainer';

import { clearAuthSession } from '@/features/auth/services/authService';
import { logout } from '@/features/auth/store/authSlice';

import {
  changeCurrentUserPassword,
  getCurrentUserProfile,
  updateCurrentUserProfile,
} from '@/features/users/services/userService';

import { bookingService } from '@/features/bookings/services/bookingService';

import type { BookingResponse } from '@/features/bookings/types/booking';

import type { UserProfile } from '@/features/users/types/user';

import { getApiErrorMessage } from '@/utils/getApiErrorMessage';

const BOOKING_PAGE_SIZE = 100;

interface ProfileFormState {
  username: string;
  firstName: string;
  lastName: string;
}

interface PasswordFormState {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

interface BookingDisplayStatus {
  label: string;
  color: 'success' | 'info' | 'default';
}

const INITIAL_PASSWORD_FORM: PasswordFormState = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
};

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

function getLocalDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function getBookingDisplayStatus(booking: BookingResponse): BookingDisplayStatus | null {
  if (booking.status !== 'ACTIVE') {
    return null;
  }

  const today = getLocalDate();

  if (today < booking.startDate) {
    return {
      label: 'Запланировано',
      color: 'info',
    };
  }

  if (today >= booking.endDate) {
    return {
      label: 'Завершено',
      color: 'default',
    };
  }

  return {
    label: 'Активно',
    color: 'success',
  };
}

export function AccountPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileForm, setProfileForm] = useState<ProfileFormState>({
    username: '',
    firstName: '',
    lastName: '',
  });

  const [passwordForm, setPasswordForm] = useState<PasswordFormState>(INITIAL_PASSWORD_FORM);

  const [bookings, setBookings] = useState<BookingResponse[]>([]);
  const [bookingPage, setBookingPage] = useState(0);
  const [bookingTotalPages, setBookingTotalPages] = useState(0);

  const [loading, setLoading] = useState(true);
  const [profileSaving, setProfileSaving] = useState(false);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingCancelling, setBookingCancelling] = useState(false);

  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');
  const [bookingError, setBookingError] = useState('');

  const [bookingToCancel, setBookingToCancel] = useState<BookingResponse | null>(null);

  const visibleBookings = bookings
    .map((booking) => ({
      booking,
      displayStatus: getBookingDisplayStatus(booking),
    }))
    .filter(
      (
        item,
      ): item is {
        booking: BookingResponse;
        displayStatus: BookingDisplayStatus;
      } => item.displayStatus !== null,
    );

  const loadBookings = useCallback(async (pageNumber = 0) => {
    setBookingLoading(true);
    setBookingError('');

    try {
      const result = await bookingService.getMyBookings(pageNumber, BOOKING_PAGE_SIZE);

      setBookings(result.content);
      setBookingPage(result.number);
      setBookingTotalPages(result.totalPages);
    } catch (error) {
      setBookingError(getApiErrorMessage(error, 'Не удалось загрузить список бронирований.'));
    } finally {
      setBookingLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function loadAccountData() {
      setLoading(true);
      setProfileError('');

      try {
        const [profileResult, bookingsResult] = await Promise.all([
          getCurrentUserProfile(),
          bookingService.getMyBookings(0, BOOKING_PAGE_SIZE),
        ]);

        if (!isMounted) {
          return;
        }

        setProfile(profileResult);
        setProfileForm({
          username: profileResult.username,
          firstName: profileResult.firstName ?? '',
          lastName: profileResult.lastName ?? '',
        });

        setBookings(bookingsResult.content);
        setBookingPage(bookingsResult.number);
        setBookingTotalPages(bookingsResult.totalPages);
      } catch (error) {
        if (isMounted) {
          setProfileError(
            getApiErrorMessage(error, 'Не удалось загрузить данные личного кабинета.'),
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    void loadAccountData();

    return () => {
      isMounted = false;
    };
  }, []);

  function handleProfileFieldChange(field: keyof ProfileFormState, value: string) {
    setProfileForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function handleProfileSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setProfileError('');
    setProfileSuccess('');

    const username = profileForm.username.trim();
    const firstName = profileForm.firstName.trim();
    const lastName = profileForm.lastName.trim();

    if (username.length < 3 || username.length > 50) {
      setProfileError('Имя пользователя должно содержать от 3 до 50 символов.');
      return;
    }

    if (!/^[a-zA-Z0-9._-]+$/.test(username)) {
      setProfileError(
        'Имя пользователя может содержать только латинские буквы, цифры, точку, дефис и подчёркивание.',
      );
      return;
    }

    if (!firstName || firstName.length > 100) {
      setProfileError('Укажите имя длиной не более 100 символов.');
      return;
    }

    if (!lastName || lastName.length > 100) {
      setProfileError('Укажите фамилию длиной не более 100 символов.');
      return;
    }

    setProfileSaving(true);

    try {
      const updatedProfile = await updateCurrentUserProfile({
        username,
        firstName,
        lastName,
      });

      setProfile(updatedProfile);
      setProfileForm({
        username: updatedProfile.username,
        firstName: updatedProfile.firstName ?? '',
        lastName: updatedProfile.lastName ?? '',
      });

      if (profile && profile.username.toLowerCase() !== updatedProfile.username.toLowerCase()) {
        clearAuthSession();
        dispatch(logout());
        navigate('/login', {
          replace: true,
          state: {
            message: 'Имя пользователя изменено. Войдите в систему с новым именем пользователя.',
          },
        });
        return;
      }

      setProfileSuccess('Личные данные успешно обновлены.');
    } catch (error) {
      setProfileError(getApiErrorMessage(error, 'Не удалось сохранить личные данные.'));
    } finally {
      setProfileSaving(false);
    }
  }

  async function handleCancelBooking() {
    if (!bookingToCancel) {
      return;
    }

    setBookingCancelling(true);
    setBookingError('');

    try {
      await bookingService.cancelBooking(bookingToCancel.id);
      setBookingToCancel(null);
      await loadBookings(bookingPage);
    } catch (error) {
      setBookingError(getApiErrorMessage(error, 'Не удалось отменить бронирование.'));
    } finally {
      setBookingCancelling(false);
    }
  }

  function handleBookingPageChange(_event: React.ChangeEvent<unknown>, value: number) {
    void loadBookings(value - 1);
  }

  if (loading) {
    return (
      <PageContainer maxWidth="lg">
        <Stack alignItems="center" sx={{ py: 8 }}>
          <CircularProgress />
        </Stack>
      </PageContainer>
    );
  }

  return (
    <PageContainer maxWidth="lg">
      <Stack spacing={4}>
        <Box>
          <Typography variant="h4" fontWeight={700}>
            Личный кабинет
          </Typography>

          <Typography color="text.secondary" sx={{ mt: 1 }}>
            Управляйте личными данными, паролем и бронированиями.
          </Typography>
        </Box>

        {profileError && <Alert severity="error">{profileError}</Alert>}

        {profile && (
          <Paper
            component="section"
            elevation={0}
            sx={{
              p: { xs: 2, md: 4 },
              border: '1px solid #E5EAF0',
              borderRadius: 3,
            }}
          >
            <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 3 }}>
              <EditOutlinedIcon color="primary" />

              <Typography variant="h5" fontWeight={700}>
                Личные данные
              </Typography>
            </Stack>

            {profileSuccess && (
              <Alert severity="success" sx={{ mb: 2 }}>
                {profileSuccess}
              </Alert>
            )}

            <Box component="form" onSubmit={handleProfileSubmit}>
              <Stack spacing={2}>
                <TextField
                  label="Имя пользователя"
                  value={profileForm.username}
                  onChange={(event) => handleProfileFieldChange('username', event.target.value)}
                  required
                  fullWidth
                  inputProps={{ maxLength: 50 }}
                  helperText="От 3 до 50 символов: латинские буквы, цифры, точка, дефис и подчёркивание."
                />

                <TextField
                  label="Имя"
                  value={profileForm.firstName}
                  onChange={(event) => handleProfileFieldChange('firstName', event.target.value)}
                  required
                  fullWidth
                  inputProps={{ maxLength: 100 }}
                />

                <TextField
                  label="Фамилия"
                  value={profileForm.lastName}
                  onChange={(event) => handleProfileFieldChange('lastName', event.target.value)}
                  required
                  fullWidth
                  inputProps={{ maxLength: 100 }}
                />

                <Box>
                  <Button type="submit" variant="contained" disabled={profileSaving}>
                    {profileSaving ? 'Сохранение...' : 'Сохранить изменения'}
                  </Button>
                </Box>
              </Stack>
            </Box>
          </Paper>
        )}

        <Paper
          component="section"
          elevation={0}
          sx={{
            p: { xs: 2, md: 4 },
            border: '1px solid #E5EAF0',
            borderRadius: 3,
          }}
        >
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            alignItems={{ xs: 'stretch', sm: 'center' }}
            justifyContent="space-between"
            spacing={2}
            sx={{ mb: 3 }}
          >
            <Stack direction="row" alignItems="center" spacing={1}>
              <HomeWorkOutlinedIcon color="primary" />

              <Typography variant="h5" fontWeight={700}>
                Мои объявления
              </Typography>
            </Stack>

            <Button variant="outlined" onClick={() => navigate('/my-properties')}>
              Управление объявлениями
            </Button>
          </Stack>

          <Typography color="text.secondary">
            Создавайте, редактируйте и архивируйте объявления, а также управляйте фотографиями
            объектов.
          </Typography>
        </Paper>

        <Paper
          component="section"
          elevation={0}
          sx={{
            p: { xs: 2, md: 4 },
            border: '1px solid #E5EAF0',
            borderRadius: 3,
          }}
        >
          <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 3 }}>
            <EventOutlinedIcon color="primary" />

            <Typography variant="h5" fontWeight={700}>
              Мои бронирования
            </Typography>
          </Stack>

          {bookingError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {bookingError}
            </Alert>
          )}

          {bookingLoading ? (
            <Stack alignItems="center" sx={{ py: 4 }}>
              <CircularProgress />
            </Stack>
          ) : visibleBookings.length === 0 ? (
            <Alert severity="info">У вас пока нет активных или предстоящих бронирований.</Alert>
          ) : (
            <Stack spacing={2}>
              {visibleBookings.map(({ booking, displayStatus }) => (
                <Card key={booking.id} variant="outlined">
                  <CardContent>
                    <Stack
                      direction={{
                        xs: 'column',
                        sm: 'row',
                      }}
                      alignItems={{
                        xs: 'stretch',
                        sm: 'flex-start',
                      }}
                      justifyContent="space-between"
                      spacing={2}
                    >
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="h6" fontWeight={600}>
                          {booking.propertyTitle}
                        </Typography>

                        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                          Заезд: {formatDate(booking.startDate)}
                        </Typography>

                        <Typography variant="body2" color="text.secondary">
                          Выезд: {formatDate(booking.endDate)}
                        </Typography>

                        <Typography fontWeight={600} sx={{ mt: 1 }}>
                          Стоимость: {formatPrice(booking.totalPrice)}
                        </Typography>

                        <Typography
                          variant="caption"
                          color="text.secondary"
                          display="block"
                          sx={{ mt: 1 }}
                        >
                          Создано: {formatDateTime(booking.createdAt)}
                        </Typography>
                      </Box>

                      <Stack
                        alignItems={{
                          xs: 'flex-start',
                          sm: 'flex-end',
                        }}
                        spacing={1}
                      >
                        <Chip
                          label={displayStatus.label}
                          color={displayStatus.color}
                          size="small"
                        />

                        <Button
                          size="small"
                          onClick={() => navigate(`/properties/${booking.propertyId}`)}
                        >
                          Открыть объявление
                        </Button>

                        {displayStatus.label !== 'Завершено' && (
                          <Button
                            size="small"
                            color="error"
                            variant="outlined"
                            onClick={() => setBookingToCancel(booking)}
                          >
                            Отменить бронирование
                          </Button>
                        )}
                      </Stack>
                    </Stack>
                  </CardContent>
                </Card>
              ))}

              {bookingTotalPages > 1 && (
                <>
                  <Divider />

                  <Box display="flex" justifyContent="center" sx={{ pt: 1 }}>
                    <Pagination
                      count={bookingTotalPages}
                      page={bookingPage + 1}
                      onChange={handleBookingPageChange}
                      color="primary"
                    />
                  </Box>
                </>
              )}
            </Stack>
          )}
        </Paper>
      </Stack>

      <Dialog
        open={Boolean(bookingToCancel)}
        onClose={() => {
          if (!bookingCancelling) {
            setBookingToCancel(null);
          }
        }}
      >
        <DialogTitle>Отменить бронирование?</DialogTitle>

        <DialogContent>
          <DialogContentText>
            Вы действительно хотите отменить бронирование «{bookingToCancel?.propertyTitle}»? Это
            действие освободит выбранный период проживания.
          </DialogContentText>
        </DialogContent>

        <DialogActions>
          <Button onClick={() => setBookingToCancel(null)} disabled={bookingCancelling}>
            Не отменять
          </Button>

          <Button
            color="error"
            variant="contained"
            onClick={handleCancelBooking}
            disabled={bookingCancelling}
          >
            {bookingCancelling ? 'Отмена...' : 'Подтвердить отмену'}
          </Button>
        </DialogActions>
      </Dialog>
    </PageContainer>
  );
}
