import type { ReactNode } from 'react';

import { Box, Typography } from '@mui/material';

import SearchOffOutlinedIcon from '@mui/icons-material/SearchOffOutlined';

interface EmptyStateProps {
  title?: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({
  title = 'Ничего не найдено',
  description = 'Попробуйте изменить параметры поиска.',
  action,
}: EmptyStateProps) {
  return (
    <Box
      sx={{
        py: 8,
        px: 3,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        gap: 2,
        backgroundColor: '#EAF5FF',
        borderRadius: 2,
      }}
    >
      <SearchOffOutlinedIcon
        sx={{
          fontSize: 56,
          color: '#2196F3',
        }}
      />

      <Typography variant="h5" fontWeight={600}>
        {title}
      </Typography>

      <Typography color="text.secondary">{description}</Typography>

      {action}
    </Box>
  );
}
