import { Box, Button, Container, Typography } from '@mui/material';
import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <Container maxWidth="sm">
      <Box
        sx={{
          minHeight: '60vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          gap: 2,
        }}
      >
        <Typography variant="h1">404</Typography>

        <Typography variant="h5">Страница не найдена</Typography>

        <Button component={Link} to="/" variant="contained">
          На главную
        </Button>
      </Box>
    </Container>
  );
}
