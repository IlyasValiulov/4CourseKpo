import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CardMedia,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Pagination,
  Stack,
  Typography,
} from '@mui/material';

import AddIcon from '@mui/icons-material/Add';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import ArchiveOutlinedIcon from '@mui/icons-material/ArchiveOutlined';
import PhotoLibraryOutlinedIcon from '@mui/icons-material/PhotoLibraryOutlined';

import { PageContainer } from '@/components/common/PageContainer';
import { PropertyForm } from '@/components/ui/PropertyForm';
import { PropertyImageManager } from '@/components/ui/PropertyImageManager';

import {
  archiveProperty,
  createProperty,
  getImageUrl,
  getMyArchivedProperties,
  getMyProperties,
  getPropertyImages,
  updateProperty,
} from '@/features/properties/services/propertyService';

import type {
  Property,
  PropertyImage,
  PropertyRequest,
} from '@/features/properties/types/property';

type ManagementMode = 'list' | 'create' | 'edit' | 'images';

const PAGE_SIZE = 10;

export function PropertyManagementPage() {
  const navigate = useNavigate();

  const [mode, setMode] = useState<ManagementMode>('list');

  const [properties, setProperties] = useState<Property[]>([]);
  const [archivedProperties, setArchivedProperties] = useState<Property[]>([]);

  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);

  const [propertyImages, setPropertyImages] = useState<Record<number, string | null>>({});

  const [archivedPropertyImages, setArchivedPropertyImages] = useState<
    Record<number, string | null>
  >({});

  const [images, setImages] = useState<PropertyImage[]>([]);

  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [archivedPage, setArchivedPage] = useState(0);
  const [archivedTotalPages, setArchivedTotalPages] = useState(0);

  const [loading, setLoading] = useState(true);
  const [archivedLoading, setArchivedLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState('');

  const [archiveDialogOpen, setArchiveDialogOpen] = useState(false);
  const [propertyToArchive, setPropertyToArchive] = useState<Property | null>(null);

  const loadImages = async (items: Property[]) => {
    const entries = await Promise.all(
      items.map(async (property) => {
        try {
          const propertyImageList = await getPropertyImages(property.id);
          const mainImage = propertyImageList[0];

          return [property.id, mainImage ? getImageUrl(mainImage.url) : null] as const;
        } catch {
          return [property.id, null] as const;
        }
      }),
    );

    return Object.fromEntries(entries);
  };

  const loadProperties = useCallback(async (pageNumber = 0) => {
    setLoading(true);

    try {
      let result = await getMyProperties(pageNumber, PAGE_SIZE);

      if (result.content.length === 0 && result.number > 0) {
        result = await getMyProperties(result.number - 1, PAGE_SIZE);
      }

      setProperties(result.content);
      setPage(result.number);
      setTotalPages(result.totalPages);

      const imageMap = await loadImages(result.content);
      setPropertyImages(imageMap);
    } catch {
      setError('Не удалось загрузить ваши объявления.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadArchivedProperties = useCallback(async (pageNumber = 0) => {
    setArchivedLoading(true);

    try {
      let result = await getMyArchivedProperties(pageNumber, PAGE_SIZE);

      if (result.content.length === 0 && result.number > 0) {
        result = await getMyArchivedProperties(result.number - 1, PAGE_SIZE);
      }

      setArchivedProperties(result.content);
      setArchivedPage(result.number);
      setArchivedTotalPages(result.totalPages);

      const imageMap = await loadImages(result.content);
      setArchivedPropertyImages(imageMap);
    } catch {
      setError('Не удалось загрузить архивные объявления.');
    } finally {
      setArchivedLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProperties(0);
    void loadArchivedProperties(0);
  }, [loadProperties, loadArchivedProperties]);

  const handleCreate = async (request: PropertyRequest) => {
    setSaving(true);
    setError('');

    try {
      const createdProperty = await createProperty(request);

      setSelectedProperty(createdProperty);
      setImages([]);
      setMode('images');
    } catch {
      setError('Не удалось создать объявление.');
      throw new Error('Не удалось создать объявление.');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (request: PropertyRequest) => {
    if (!selectedProperty) {
      return;
    }

    setSaving(true);
    setError('');

    try {
      const updatedProperty = await updateProperty(selectedProperty.id, request);

      setSelectedProperty(updatedProperty);
      setMode('list');

      await loadProperties(page);
    } catch {
      setError('Не удалось обновить объявление.');
      throw new Error('Не удалось обновить объявление.');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (property: Property) => {
    setSelectedProperty(property);
    setError('');
    setMode('edit');
  };

  const handleManageImages = (property: Property) => {
    setSelectedProperty(property);
    setImages([]);
    setError('');
    setMode('images');
  };

  const handleImagesChange = (updatedImages: PropertyImage[]) => {
    setImages(updatedImages);
  };

  const handleFinishImageManagement = async () => {
    if (!selectedProperty) {
      return;
    }

    setSaving(true);
    setError('');

    try {
      const currentImages = await getPropertyImages(selectedProperty.id);

      if (currentImages.length === 0) {
        setError(
          'Для завершения создания объявления необходимо загрузить хотя бы одну фотографию.',
        );

        return;
      }

      setSelectedProperty(null);
      setImages([]);
      setMode('list');

      await loadProperties(0);
    } catch {
      setError('Не удалось проверить загруженные фотографии.');
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async () => {
    if (!propertyToArchive) {
      return;
    }

    setSaving(true);
    setError('');

    try {
      await archiveProperty(propertyToArchive.id);

      setArchiveDialogOpen(false);
      setPropertyToArchive(null);

      await Promise.all([loadProperties(page), loadArchivedProperties(archivedPage)]);
    } catch {
      setError('Не удалось архивировать объявление.');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setSelectedProperty(null);
    setImages([]);
    setError('');
    setMode('list');
  };

  const handlePageChange = (_event: React.ChangeEvent<unknown>, value: number) => {
    void loadProperties(value - 1);
  };

  const handleArchivedPageChange = (_event: React.ChangeEvent<unknown>, value: number) => {
    void loadArchivedProperties(value - 1);
  };

  const renderPropertyCard = (property: Property, archived = false) => {
    const imageUrl = archived ? archivedPropertyImages[property.id] : propertyImages[property.id];

    return (
      <Card key={property.id} variant="outlined">
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
          {imageUrl ? (
            <CardMedia
              component="img"
              image={imageUrl}
              alt={property.title}
              sx={{
                width: { xs: '100%', md: 220 },
                height: 180,
                objectFit: 'cover',
              }}
            />
          ) : (
            <Box
              sx={{
                width: { xs: '100%', md: 220 },
                height: 180,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                bgcolor: '#EAF5FF',
              }}
            >
              <PhotoLibraryOutlinedIcon color="disabled" sx={{ fontSize: 48 }} />
            </Box>
          )}

          <CardContent sx={{ flex: 1 }}>
            <Stack direction="row" alignItems="center" spacing={1} flexWrap="wrap">
              <Typography variant="h6" fontWeight={600}>
                {property.title}
              </Typography>

              {archived && <Chip label="В архиве" size="small" color="default" />}
            </Stack>

            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              {property.address}
            </Typography>

            <Typography fontWeight={600} sx={{ mt: 1 }}>
              {new Intl.NumberFormat('ru-RU').format(property.pricePerDay)} ₽ / сутки
            </Typography>

            {!archived && (
              <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ mt: 2 }}>
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<EditOutlinedIcon />}
                  onClick={() => handleEdit(property)}
                >
                  Редактировать
                </Button>

                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<PhotoLibraryOutlinedIcon />}
                  onClick={() => handleManageImages(property)}
                >
                  Фотографии
                </Button>

                <Button
                  size="small"
                  variant="outlined"
                  color="error"
                  startIcon={<ArchiveOutlinedIcon />}
                  onClick={() => {
                    setPropertyToArchive(property);
                    setArchiveDialogOpen(true);
                  }}
                >
                  Архивировать
                </Button>

                <Button size="small" onClick={() => navigate(`/properties/${property.id}`)}>
                  Открыть
                </Button>
              </Stack>
            )}
          </CardContent>
        </Stack>
      </Card>
    );
  };

  const renderPropertyList = () => (
    <>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        alignItems={{ xs: 'stretch', sm: 'center' }}
        justifyContent="space-between"
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Typography variant="h4" fontWeight={700}>
          Мои объявления
        </Typography>

        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => {
            setSelectedProperty(null);
            setError('');
            setMode('create');
          }}
        >
          Добавить объявление
        </Button>
      </Stack>

      <Stack spacing={2}>
        <Typography variant="h5" fontWeight={600}>
          Активные объявления
        </Typography>

        {loading ? (
          <Stack alignItems="center" sx={{ py: 5 }}>
            <CircularProgress />
          </Stack>
        ) : properties.length === 0 ? (
          <Alert severity="info">У вас пока нет активных объявлений.</Alert>
        ) : (
          <>
            {properties.map((property) => renderPropertyCard(property))}

            {totalPages > 1 && (
              <Box display="flex" justifyContent="center" sx={{ pt: 2 }}>
                <Pagination
                  count={totalPages}
                  page={page + 1}
                  onChange={handlePageChange}
                  color="primary"
                />
              </Box>
            )}
          </>
        )}
      </Stack>

      <Stack spacing={2} sx={{ mt: 5 }}>
        <Typography variant="h5" fontWeight={600}>
          Архивные объявления
        </Typography>

        {archivedLoading ? (
          <Stack alignItems="center" sx={{ py: 4 }}>
            <CircularProgress />
          </Stack>
        ) : archivedProperties.length === 0 ? (
          <Alert severity="info">В архиве пока нет объявлений.</Alert>
        ) : (
          <>
            {archivedProperties.map((property) => renderPropertyCard(property, true))}

            {archivedTotalPages > 1 && (
              <Box display="flex" justifyContent="center" sx={{ pt: 2 }}>
                <Pagination
                  count={archivedTotalPages}
                  page={archivedPage + 1}
                  onChange={handleArchivedPageChange}
                  color="primary"
                />
              </Box>
            )}
          </>
        )}
      </Stack>
    </>
  );

  return (
    <PageContainer>
      <Stack spacing={3}>
        {error && (
          <Alert severity="error" onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        {mode === 'list' && renderPropertyList()}

        {mode === 'create' && (
          <PropertyForm loading={saving} onSubmit={handleCreate} onCancel={handleCancel} />
        )}

        {mode === 'edit' && selectedProperty && (
          <Stack spacing={3}>
            <PropertyForm
              property={selectedProperty}
              loading={saving}
              onSubmit={handleUpdate}
              onCancel={handleCancel}
            />

            <Button variant="outlined" onClick={() => handleManageImages(selectedProperty)}>
              Управление фотографиями
            </Button>
          </Stack>
        )}

        {mode === 'images' && selectedProperty && (
          <Stack spacing={3}>
            <Typography variant="h5" fontWeight={600}>
              Фотографии объявления
            </Typography>

            <PropertyImageManager
              propertyId={selectedProperty.id}
              onImagesChange={handleImagesChange}
              required
            />

            <Stack direction="row" spacing={2} flexWrap="wrap">
              <Button
                variant="contained"
                onClick={handleFinishImageManagement}
                disabled={saving || images.length === 0}
              >
                {saving ? 'Проверка...' : 'Завершить'}
              </Button>

              <Button variant="outlined" color="inherit" onClick={handleCancel} disabled={saving}>
                Отмена
              </Button>
            </Stack>
          </Stack>
        )}
      </Stack>

      <Dialog
        open={archiveDialogOpen}
        onClose={() => {
          if (!saving) {
            setArchiveDialogOpen(false);
            setPropertyToArchive(null);
          }
        }}
      >
        <DialogTitle>Архивировать объявление?</DialogTitle>

        <DialogContent>
          <DialogContentText>
            Объявление «{propertyToArchive?.title}» будет архивировано и перестанет отображаться в
            общем каталоге.
          </DialogContentText>
        </DialogContent>

        <DialogActions>
          <Button
            onClick={() => {
              setArchiveDialogOpen(false);
              setPropertyToArchive(null);
            }}
            disabled={saving}
          >
            Отмена
          </Button>

          <Button color="error" onClick={handleArchive} disabled={saving}>
            {saving ? 'Архивация...' : 'Архивировать'}
          </Button>
        </DialogActions>
      </Dialog>
    </PageContainer>
  );
}
