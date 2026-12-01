import { Alert, AlertTitle } from '@mui/material';

interface ErrorMessageProps {
  message: string;
  title?: string;
}

export function ErrorMessage({ message, title = 'Произошла ошибка' }: ErrorMessageProps) {
  return (
    <Alert
      severity="error"
      variant="outlined"
      sx={{
        borderRadius: 2,
      }}
    >
      <AlertTitle>{title}</AlertTitle>

      {message}
    </Alert>
  );
}
