import { Box } from '@mui/material';
import { Outlet } from 'react-router-dom';

import { Header } from './Header';
import { Footer } from './Footer';

export function MainLayout() {
  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: '#FFFFFF',
      }}
    >
      <Header />

      <Box
        component="main"
        sx={{
          flex: 1,
          width: '100%',
        }}
      >
        <Outlet />
      </Box>

      <Footer />
    </Box>
  );
}
