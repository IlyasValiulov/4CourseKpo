import { Box, Container, Typography } from '@mui/material';

export function Footer() {
  return (
    <Box
      component="footer"
      sx={{
        mt: 'auto',
        py: 3,
        backgroundColor: '#EAF5FF',
        borderTop: '1px solid #DCEEFF',
      }}
    >
      <Container maxWidth="xl">
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: 2,
          }}
        >
          <Typography variant="body2" color="text.secondary">
            © {new Date().getFullYear()} Rental. Сервис аренды жилья.
          </Typography>
        </Box>
      </Container>
    </Box>
  );
}
