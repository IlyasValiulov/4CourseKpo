import { Avatar, Box, Button, Paper, Rating, Typography } from '@mui/material';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';

import type { Review } from '@/features/reviews/types/review';

interface ReviewCardProps {
  review: Review;
  currentUserId: number | null;
  onDelete: (reviewId: number) => void;
  deleting?: boolean;
}

function formatReviewDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '';
  }

  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function ReviewCard({ review, currentUserId, onDelete, deleting = false }: ReviewCardProps) {
  const isOwnReview = currentUserId === review.userId;

  return (
    <Paper
      elevation={0}
      sx={{
        p: 3,
        border: '1px solid #E5EAF0',
        borderRadius: 2,
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 2,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1.5,
            minWidth: 0,
          }}
        >
          <Avatar
            sx={{
              width: 44,
              height: 44,
              backgroundColor: '#2196F3',
            }}
          >
            {review.username.charAt(0).toUpperCase()}
          </Avatar>

          <Box sx={{ minWidth: 0 }}>
            <Typography fontWeight={600}>{review.username}</Typography>

            <Typography variant="body2" color="text.secondary">
              {formatReviewDate(review.createdAt)}
            </Typography>
          </Box>
        </Box>

        {isOwnReview && (
          <Button
            color="error"
            size="small"
            startIcon={<DeleteOutlineIcon />}
            disabled={deleting}
            onClick={() => onDelete(review.id)}
          >
            Удалить
          </Button>
        )}
      </Box>

      <Rating value={review.rating} readOnly precision={1} sx={{ mt: 2, mb: 1 }} />

      <Typography
        variant="body1"
        sx={{
          whiteSpace: 'pre-wrap',
          overflowWrap: 'anywhere',
        }}
      >
        {review.text}
      </Typography>
    </Paper>
  );
}
