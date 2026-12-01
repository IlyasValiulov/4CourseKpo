import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  IconButton,
  ImageList,
  ImageListItem,
  ImageListItemBar,
  Stack,
  Typography,
} from '@mui/material';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import AddPhotoAlternateOutlinedIcon from '@mui/icons-material/AddPhotoAlternateOutlined';

import {
  deletePropertyImage,
  getImageUrl,
  getPropertyImages,
  uploadPropertyImage,
} from '@/features/properties/services/propertyService';

import type { PropertyImage } from '@/features/properties/types/property';

interface PropertyImageManagerProps {
  propertyId: number;
  onImagesChange?: (images: PropertyImage[]) => void;
  required?: boolean;
}

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function PropertyImageManager({
  propertyId,
  onImagesChange,
  required = false,
}: PropertyImageManagerProps) {
  const [images, setImages] = useState<PropertyImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deletingImageId, setDeletingImageId] = useState<number | null>(null);
  const [error, setError] = useState('');

  const loadImages = async () => {
    setLoading(true);
    setError('');

    try {
      const result = await getPropertyImages(propertyId);

      setImages(result);
      onImagesChange?.(result);
    } catch {
      setError('Не удалось загрузить список фотографий.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadImages();
  }, [propertyId]);

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);

    event.target.value = '';

    if (files.length === 0) {
      return;
    }

    const invalidFile = files.find(
      (file) => !ALLOWED_TYPES.includes(file.type) || file.size > MAX_FILE_SIZE,
    );

    if (invalidFile) {
      setError('Допускаются JPEG, PNG и WebP размером не более 10 МБ.');
      return;
    }

    setUploading(true);
    setError('');

    try {
      for (const file of files) {
        await uploadPropertyImage(propertyId, file);
      }

      await loadImages();
    } catch {
      setError(
        'Не удалось загрузить одну или несколько фотографий. ' +
          'Проверьте список загруженных изображений и повторите попытку.',
      );

      await loadImages();
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (imageId: number) => {
    setDeletingImageId(imageId);
    setError('');

    try {
      await deletePropertyImage(imageId);
      await loadImages();
    } catch {
      setError('Не удалось удалить фотографию.');
    } finally {
      setDeletingImageId(null);
    }
  };

  if (loading) {
    return (
      <Stack alignItems="center" sx={{ py: 4 }}>
        <CircularProgress />
      </Stack>
    );
  }

  return (
    <Stack spacing={2}>
      <Box>
        <Typography variant="h6" fontWeight={600}>
          Фотографии {required ? '*' : ''}
        </Typography>

        <Typography variant="body2" color="text.secondary">
          Первая загруженная фотография используется как главная. Форматы JPEG, PNG, WebP.
          Максимальный размер — 10 МБ.
        </Typography>
      </Box>

      {error && <Alert severity="error">{error}</Alert>}

      {images.length > 0 && (
        <ImageList cols={3} gap={12}>
          {images.map((image, index) => (
            <ImageListItem key={image.id}>
              <Box
                component="img"
                src={getImageUrl(image.url)}
                alt={image.fileName}
                loading="lazy"
                sx={{
                  width: '100%',
                  height: 180,
                  objectFit: 'cover',
                  borderRadius: 1,
                }}
              />

              <ImageListItemBar
                title={index === 0 ? 'Главная фотография' : image.fileName}
                actionIcon={
                  <IconButton
                    aria-label="Удалить фотографию"
                    onClick={() => handleDelete(image.id)}
                    disabled={deletingImageId === image.id}
                    sx={{ color: 'white' }}
                  >
                    {deletingImageId === image.id ? (
                      <CircularProgress size={20} color="inherit" />
                    ) : (
                      <DeleteOutlineIcon />
                    )}
                  </IconButton>
                }
              />
            </ImageListItem>
          ))}
        </ImageList>
      )}

      {images.length === 0 && (
        <Alert severity={required ? 'warning' : 'info'}>Фотографии ещё не добавлены.</Alert>
      )}

      <Button
        component="label"
        variant="outlined"
        startIcon={<AddPhotoAlternateOutlinedIcon />}
        disabled={uploading}
      >
        {uploading ? 'Загрузка...' : 'Добавить фотографии'}

        <input
          hidden
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={handleUpload}
        />
      </Button>

      {required && images.length === 0 && (
        <Typography color="error" variant="body2">
          Для публикации объявления необходимо загрузить хотя бы одну фотографию.
        </Typography>
      )}
    </Stack>
  );
}
