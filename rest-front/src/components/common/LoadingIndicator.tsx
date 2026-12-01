import { Box, CircularProgress, Typography } from '@mui/material';

interface LoadingIndicatorProps {
  message?: string;
  fullHeight?: boolean;
}

export function LoadingIndicator({
  message = 'Загрузка...',
  fullHeight = false,
}: LoadingIndicatorProps) {
  return (
    <Box
      sx={{
        minHeight: fullHeight ? '60vh' : 160,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2,
      }}
    >
      <CircularProgress color="primary" />

      <Typography color="text.secondary">{message}</Typography>
    </Box>
  );
}
