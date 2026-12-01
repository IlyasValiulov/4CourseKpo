import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useLocation, useNavigate } from 'react-router-dom';

import { Alert, Box, Button, Paper, TextField, Typography } from '@mui/material';

import { PageContainer } from '@/components/common/PageContainer';
import { useAppDispatch } from '@/app/store/hooks';

import { login } from '@/features/auth/services/authService';
import { setCredentials } from '@/features/auth/store/authSlice';
import { getApiErrorMessage } from '@/utils/getApiErrorMessage';

const loginSchema = z.object({
  login: z.string().trim().min(1, 'Введите имя пользователя или email'),

  password: z.string().min(1, 'Введите пароль'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      login: '',
      password: '',
    },
  });

  async function onSubmit(values: LoginFormValues) {
    setServerError(null);

    try {
      const authResponse = await login(values);

      dispatch(setCredentials(authResponse));

      const destination = location.state?.from?.pathname || '/account';

      navigate(destination, { replace: true });
    } catch (error) {
      setServerError(getApiErrorMessage(error, 'Не удалось выполнить вход.'));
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
          Вход
        </Typography>

        <Typography color="text.secondary" sx={{ mb: 3 }}>
          Войдите в аккаунт, чтобы пользоваться всеми возможностями сервиса.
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
            label="Имя пользователя или email"
            autoComplete="username"
            error={Boolean(errors.login)}
            helperText={errors.login?.message}
            {...register('login')}
          />

          <TextField
            fullWidth
            label="Пароль"
            type="password"
            autoComplete="current-password"
            error={Boolean(errors.password)}
            helperText={errors.password?.message}
            {...register('password')}
          />

          <Button
            type="submit"
            variant="contained"
            size="large"
            disabled={isSubmitting}
            sx={{ mt: 1 }}
          >
            {isSubmitting ? 'Выполняется вход...' : 'Войти'}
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
          Нет аккаунта?{' '}
          <Box
            component="span"
            onClick={() => navigate('/register')}
            sx={{
              color: '#2196F3',
              cursor: 'pointer',
              '&:hover': {
                textDecoration: 'underline',
              },
            }}
          >
            Зарегистрироваться
          </Box>
        </Typography>
      </Paper>
    </PageContainer>
  );
}
