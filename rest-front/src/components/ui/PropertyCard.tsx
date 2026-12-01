import { Box, Card, CardActionArea, CardContent, CardMedia, Typography } from '@mui/material';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import { Link as RouterLink } from 'react-router-dom';

export interface PropertyCardProps {
  id: number;
  title: string;
  address: string;
  pricePerDay: number;
  imageUrl?: string | null;
  description?: string;
}

export function PropertyCard({
  id,
  title,
  address,
  pricePerDay,
  imageUrl,
  description,
}: PropertyCardProps) {
  const formattedPrice = new Intl.NumberFormat('ru-RU', {
    maximumFractionDigits: 2,
  }).format(pricePerDay);

  return (
    <Card
      elevation={0}
      sx={{
        height: '100%',
        border: '1px solid #E5EAF0',
        borderRadius: 2,
        overflow: 'hidden',
        transition: 'box-shadow 0.2s ease, transform 0.2s ease',
        '&:hover': {
          boxShadow: '0 6px 20px rgba(33, 150, 243, 0.12)',
          transform: 'translateY(-3px)',
        },
      }}
    >
      <CardActionArea
        component={RouterLink}
        to={`/properties/${id}`}
        sx={{
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'stretch',
        }}
      >
        {imageUrl ? (
          <CardMedia
            component="img"
            image={imageUrl}
            alt={title}
            sx={{
              height: 220,
              objectFit: 'cover',
            }}
          />
        ) : (
          <Box
            sx={{
              height: 220,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#EAF5FF',
            }}
          >
            <Typography color="text.secondary" variant="body2">
              Фотография отсутствует
            </Typography>
          </Box>
        )}

        <CardContent
          sx={{
            width: '100%',
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            gap: 1,
          }}
        >
          <Typography
            variant="h6"
            fontWeight={600}
            sx={{
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
            }}
          >
            {title}
          </Typography>

          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 0.5,
              color: 'text.secondary',
            }}
          >
            <LocationOnOutlinedIcon fontSize="small" />

            <Typography
              variant="body2"
              sx={{
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {address}
            </Typography>
          </Box>

          {description && (
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
              }}
            >
              {description}
            </Typography>
          )}

          <Box sx={{ mt: 'auto', pt: 1 }}>
            <Typography variant="h6" color="primary" fontWeight={700}>
              {formattedPrice} ₽
              <Typography component="span" variant="body2" color="text.secondary" fontWeight={400}>
                {' '}
                / сутки
              </Typography>
            </Typography>
          </Box>
        </CardContent>
      </CardActionArea>
    </Card>
  );
}
