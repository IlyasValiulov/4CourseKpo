import { useState } from 'react';
import type { FormEvent } from 'react';
import { Alert, Box, Button, Paper, Rating, TextField, Typography } from '@mui/material';

import type { ReviewRequest } from '@/features/reviews/types/review';

interface ReviewFormProps {
  onSubmit: (request: ReviewRequest) => Promise<void>;
}

export function ReviewForm({ onSubmit }: ReviewFormProps) {
  const [text, setText] = useState('');
  const [rating, setRating] = useState<number | null>(5);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submitting) {
      return;
    }

    const normalizedText = text.trim();

    if (normalizedText.length < 3) {
      setError('Отзыв должен содержать минимум 3 символа.');
      return;
    }

    if (normalizedText.length > 5000) {
      setError('Отзыв не должен превышать 5000 символов.');
      return;
    }

    if (rating === null) {
      setError('Поставьте оценку от 1 до 5 звёзд.');
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      await onSubmit({
        text: normalizedText,
        rating,
      });

      setText('');
      setRating(5);
    } catch {
      return;
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Paper
      elevation={0}
      sx={{
        p: 3,
        border: '1px solid #E5EAF0',
        borderRadius: 2,
      }}
    >
      <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>
        Оставить отзыв
      </Typography>

      {error && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Box
        component="form"
        onSubmit={handleSubmit}
        sx={{
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
        }}
      >
        <Box>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            Ваша оценка
          </Typography>

          <Rating
            value={rating}
            onChange={(_event, newValue) => {
              setRating(newValue);
              setError(null);
            }}
            size="large"
            disabled={submitting}
          />
        </Box>

        <TextField
          fullWidth
          multiline
          minRows={4}
          maxRows={10}
          label="Текст отзыва"
          placeholder="Расскажите о своём опыте аренды..."
          value={text}
          disabled={submitting}
          onChange={(event) => {
            setText(event.target.value);
            setError(null);
          }}
          slotProps={{
            htmlInput: {
              maxLength: 5000,
            },
          }}
          helperText={`${text.length}/5000`}
        />

        <Box
          sx={{
            display: 'flex',
            justifyContent: 'flex-end',
          }}
        >
          <Button type="submit" variant="contained" disabled={submitting}>
            {submitting ? 'Отправка...' : 'Опубликовать отзыв'}
          </Button>
        </Box>
      </Box>
    </Paper>
  );
}
