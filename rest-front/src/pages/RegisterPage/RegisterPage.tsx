import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';

import { Alert, Box, Button, Paper, TextField, Typography } from '@mui/material';

import { PageContainer } from '@/components/common/PageContainer';
import { useAppDispatch } from '@/app/store/hooks';

import { register as registerUser } from '@/features/auth/services/authService';
import { setCredentials } from '@/features/auth/store/authSlice';
import { getApiErrorMessage } from '@/utils/getApiErrorMessage';

const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'Имя пользователя должно содержать минимум 3 символа')
    .max(100, 'Максимальная длина имени пользователя — 100 символов'),

  email: z
    .string()
    .trim()
    .email('Введите корректный email')
    .max(255, 'Максимальная длина email — 255 символов'),

  password: z
    .string()
    .min(8, 'Пароль должен содержать минимум 8 символов')
    .max(72, 'Пароль не должен превышать 72 символа'),

  firstName: z.string().max(100, 'Максимальная длина имени — 100 символов'),

  lastName: z.string().max(100, 'Максимальная длина фамилии — 100 символов'),
});

type RegisterFormValues = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      username: '',
      email: '',
      password: '',
      firstName: '',
      lastName: '',
    },
  });

  async function onSubmit(values: RegisterFormValues) {
    setServerError(null);

    try {
      const authResponse = await registerUser(values);

      dispatch(setCredentials(authResponse));

      navigate('/account', { replace: true });
    } catch (error) {
      setServerError(getApiErrorMessage(error, 'Не удалось зарегистрировать аккаунт.'));
    }
  }

  return (
    <PageContainer maxWidth="sm">
      <Paper
        elevation={0}
        sx={{
          p: 4,
          border: '1px solid #E5EAF0',
          borderRadius: 3,
        }}
      >
        <Typography variant="h4" fontWeight={700} sx={{ mb: 1 }}>
          Регистрация
        </Typography>

        <Typography color="text.secondary" sx={{ mb: 3 }}>
          Создайте аккаунт, чтобы арендовать или размещать жильё.
        </Typography>

        {serverError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {serverError}
          </Alert>
        )}

        <Box
          component="form"
          onSubmit={handleSubmit(onSubmit)}
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
          }}
        >
          <TextField
            fullWidth
            label="Имя пользователя"
            autoComplete="username"
            error={Boolean(errors.username)}
            helperText={errors.username?.message}
            {...register('username')}
          />

          <TextField
            fullWidth
            label="Email"
            type="email"
            autoComplete="email"
            error={Boolean(errors.email)}
            helperText={errors.email?.message}
            {...register('email')}
          />

          <TextField
            fullWidth
            label="Пароль"
            type="password"
            autoComplete="new-password"
            error={Boolean(errors.password)}
            helperText={errors.password?.message}
            {...register('password')}
          />

          <TextField
            fullWidth
            label="Имя"
            autoComplete="given-name"
            error={Boolean(errors.firstName)}
            helperText={errors.firstName?.message}
            {...register('firstName')}
          />

          <TextField
            fullWidth
            label="Фамилия"
            autoComplete="family-name"
            error={Boolean(errors.lastName)}
            helperText={errors.lastName?.message}
            {...register('lastName')}
          />

          <Button
            type="submit"
            variant="contained"
            size="large"
            disabled={isSubmitting}
            sx={{ mt: 1 }}
          >
            {isSubmitting ? 'Регистрация...' : 'Зарегистрироваться'}
          </Button>
        </Box>

        <Typography
          variant="body2"
          color="text.secondary"
          sx={{
            mt: 3,
            textAlign: 'center',
          }}
        >
          Уже есть аккаунт?{' '}
          <Box
            component="span"
            onClick={() => navigate('/login')}
            sx={{
              color: '#2196F3',
              cursor: 'pointer',
              '&:hover': {
                textDecoration: 'underline',
              },
            }}
          >
            Войти
          </Box>
        </Typography>
      </Paper>
    </PageContainer>
  );
}
