import type { PropsWithChildren } from 'react';
import { Container } from '@mui/material';

interface PageContainerProps extends PropsWithChildren {
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl';
}

export function PageContainer({ children, maxWidth = 'xl' }: PageContainerProps) {
  return (
    <Container
      maxWidth={maxWidth}
      sx={{
        py: 4,
      }}
    >
      {children}
    </Container>
  );
}
