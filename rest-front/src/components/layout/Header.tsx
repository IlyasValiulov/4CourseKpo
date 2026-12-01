import { AppBar, Box, Button, Container, Toolbar, Typography } from '@mui/material';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import { Link as RouterLink, useNavigate } from 'react-router-dom';

import { useAppDispatch, useAppSelector } from '@/app/store/hooks';
import { logout } from '@/features/auth/store/authSlice';
import { clearAuthSession } from '@/features/auth/services/authService';

export function Header() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);

  function handleLogout() {
    clearAuthSession();
    dispatch(logout());
    navigate('/');
  }

  return (
    <AppBar
      position="static"
      elevation={0}
      sx={{
        backgroundColor: '#FFFFFF',
        borderBottom: '1px solid #E5EAF0',
      }}
    >
      <Container maxWidth="xl">
        <Toolbar
          disableGutters
          sx={{
            minHeight: 76,
            display: 'flex',
            justifyContent: 'space-between',
            gap: 3,
          }}
        >
          <Box
            component={RouterLink}
            to="/"
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              color: '#2196F3',
              textDecoration: 'none',
              flexShrink: 0,
            }}
          >
            <HomeOutlinedIcon sx={{ fontSize: 32 }} />

            <Typography
              component="span"
              variant="h5"
              sx={{
                color: '#2196F3',
                fontWeight: 700,
              }}
            >
              Rental
            </Typography>
          </Box>

          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 2,
            }}
          >
            <Button
              component={RouterLink}
              to="/"
              color="inherit"
              sx={{
                color: '#333333',
                '&:hover': {
                  color: '#2196F3',
                  backgroundColor: '#EAF5FF',
                },
              }}
            >
              Главная
            </Button>
          </Box>

          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
              flexShrink: 0,
            }}
          >
            {isAuthenticated ? (
              <>
                <Button component={RouterLink} to="/account" variant="outlined">
                  Личный кабинет
                </Button>

                <Button variant="contained" color="primary" onClick={handleLogout}>
                  Выйти
                </Button>
              </>
            ) : (
              <>
                <Button component={RouterLink} to="/login" variant="outlined">
                  Войти
                </Button>

                <Button component={RouterLink} to="/register" variant="contained">
                  Регистрация
                </Button>
              </>
            )}
          </Box>
        </Toolbar>
      </Container>
    </AppBar>
  );
}
