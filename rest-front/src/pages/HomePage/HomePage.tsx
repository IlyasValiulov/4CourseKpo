import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Grid,
  MenuItem,
  Pagination,
  Paper,
  TextField,
  Typography,
} from '@mui/material';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';

import { PageContainer } from '@/components/common/PageContainer';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { PropertyCard } from '@/components/ui/PropertyCard';

import {
  getImageUrl,
  getPropertyImages,
  searchProperties,
} from '@/features/properties/services/propertyService';

import type {
  PropertySearchParams,
  PropertySort,
  PropertyWithImage,
} from '@/features/properties/types/property';

const PAGE_SIZE = 12;

interface SearchFormValues {
  query: string;
  minPrice: string;
  maxPrice: string;
  startDate: string;
  endDate: string;
}

const initialFormValues: SearchFormValues = {
  query: '',
  minPrice: '',
  maxPrice: '',
  startDate: '',
  endDate: '',
};

const initialSearchParams: PropertySearchParams = {
  sort: 'NEWEST',
  page: 0,
  size: PAGE_SIZE,
};

export function HomePage() {
  const [formValues, setFormValues] = useState<SearchFormValues>(initialFormValues);

  const [searchParams, setSearchParams] = useState<PropertySearchParams>(initialSearchParams);

  const [properties, setProperties] = useState<PropertyWithImage[]>([]);
  const [totalPages, setTotalPages] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadProperties() {
      setLoading(true);
      setError(null);

      try {
        const response = await searchProperties(searchParams);

        const propertiesWithImages = await Promise.all(
          response.content.map(async (property) => {
            try {
              const images = await getPropertyImages(property.id);

              return {
                ...property,
                imageUrl: images.length > 0 ? getImageUrl(images[0].url) : null,
              };
            } catch {
              return {
                ...property,
                imageUrl: null,
              };
            }
          }),
        );

        if (cancelled) {
          return;
        }

        setProperties(propertiesWithImages);
        setTotalPages(response.totalPages);
      } catch {
        if (cancelled) {
          return;
        }

        setError('Не удалось загрузить объявления. Проверьте подключение к серверу.');

        setProperties([]);
        setTotalPages(0);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadProperties();

    return () => {
      cancelled = true;
    };
  }, [searchParams]);

  function handleFormChange(field: keyof SearchFormValues, value: string) {
    setFormValues((previous) => ({
      ...previous,
      [field]: value,
    }));

    setValidationError(null);
  }

  function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (formValues.minPrice && Number(formValues.minPrice) < 0) {
      setValidationError('Минимальная цена не может быть отрицательной.');
      return;
    }

    if (formValues.maxPrice && Number(formValues.maxPrice) < 0) {
      setValidationError('Максимальная цена не может быть отрицательной.');
      return;
    }

    if (
      formValues.minPrice &&
      formValues.maxPrice &&
      Number(formValues.minPrice) > Number(formValues.maxPrice)
    ) {
      setValidationError('Минимальная цена не может превышать максимальную.');
      return;
    }

    if (Boolean(formValues.startDate) !== Boolean(formValues.endDate)) {
      setValidationError('Для поиска по датам необходимо указать заезд и выезд.');
      return;
    }

    if (formValues.startDate && formValues.endDate && formValues.endDate <= formValues.startDate) {
      setValidationError('Дата выезда должна быть позже даты заезда.');
      return;
    }

    const today = new Date();
    const localToday = [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, '0'),
      String(today.getDate()).padStart(2, '0'),
    ].join('-');

    if (formValues.startDate && formValues.startDate < localToday) {
      setValidationError('Дата заезда не может быть в прошлом.');
      return;
    }

    setValidationError(null);

    setSearchParams((previous) => ({
      ...previous,
      query: formValues.query.trim() || undefined,
      minPrice: formValues.minPrice || undefined,
      maxPrice: formValues.maxPrice || undefined,
      startDate: formValues.startDate || undefined,
      endDate: formValues.endDate || undefined,
      page: 0,
    }));
  }

  function handleSortChange(sort: PropertySort) {
    setSearchParams((previous) => ({
      ...previous,
      sort,
      page: 0,
    }));
  }

  function handlePageChange(_event: React.ChangeEvent<unknown>, page: number) {
    setSearchParams((previous) => ({
      ...previous,
      page: page - 1,
    }));

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  }

  function handleResetFilters() {
    setFormValues(initialFormValues);
    setValidationError(null);
    setSearchParams(initialSearchParams);
  }

  return (
    <PageContainer>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h3" fontWeight={700} sx={{ mb: 1 }}>
          Найдите жильё для комфортного проживания
        </Typography>

        <Typography variant="body1" color="text.secondary">
          Выбирайте подходящее жильё и бронируйте его онлайн.
        </Typography>
      </Box>

      <Paper
        elevation={0}
        sx={{
          p: 3,
          mb: 4,
          backgroundColor: '#EAF5FF',
          borderRadius: 3,
        }}
      >
        <Typography variant="h5" fontWeight={600} sx={{ mb: 2 }}>
          Поиск жилья
        </Typography>

        <Box component="form" onSubmit={handleSearch}>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                label="Поиск"
                placeholder="Название, описание или адрес"
                value={formValues.query}
                onChange={(event) => handleFormChange('query', event.target.value)}
              />
            </Grid>

            <Grid size={{ xs: 12, md: 3 }}>
              <TextField
                fullWidth
                type="number"
                label="Цена от"
                value={formValues.minPrice}
                onChange={(event) => handleFormChange('minPrice', event.target.value)}
                slotProps={{
                  htmlInput: {
                    min: 0,
                  },
                }}
              />
            </Grid>

            <Grid size={{ xs: 12, md: 3 }}>
              <TextField
                fullWidth
                type="number"
                label="Цена до"
                value={formValues.maxPrice}
                onChange={(event) => handleFormChange('maxPrice', event.target.value)}
                slotProps={{
                  htmlInput: {
                    min: 0,
                  },
                }}
              />
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                type="date"
                label="Дата заезда"
                value={formValues.startDate}
                onChange={(event) => handleFormChange('startDate', event.target.value)}
                slotProps={{
                  inputLabel: {
                    shrink: true,
                  },
                }}
              />
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                type="date"
                label="Дата выезда"
                value={formValues.endDate}
                onChange={(event) => handleFormChange('endDate', event.target.value)}
                slotProps={{
                  inputLabel: {
                    shrink: true,
                  },
                }}
              />
            </Grid>
          </Grid>

          {validationError && (
            <Alert severity="warning" sx={{ mt: 2 }}>
              {validationError}
            </Alert>
          )}

          <Box
            sx={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: 2,
              mt: 2,
            }}
          >
            <Button variant="outlined" color="inherit" onClick={handleResetFilters}>
              Сбросить
            </Button>

            <Button type="submit" variant="contained" startIcon={<SearchOutlinedIcon />}>
              Найти жильё
            </Button>
          </Box>
        </Box>
      </Paper>

      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 2,
          mb: 3,
        }}
      >
        <Typography variant="h5" fontWeight={600}>
          Доступные объявления
        </Typography>

        <TextField
          select
          size="small"
          label="Сортировка"
          value={searchParams.sort}
          onChange={(event) => handleSortChange(event.target.value as PropertySort)}
          sx={{
            minWidth: 200,
            backgroundColor: '#FFFFFF',
          }}
        >
          <MenuItem value="NEWEST">Сначала новые</MenuItem>

          <MenuItem value="PRICE_ASC">Сначала дешевле</MenuItem>

          <MenuItem value="PRICE_DESC">Сначала дороже</MenuItem>
        </TextField>
      </Box>

      {loading ? (
        <LoadingIndicator message="Загружаем объявления..." fullHeight />
      ) : error ? (
        <ErrorMessage message={error} />
      ) : properties.length === 0 ? (
        <EmptyState
          title="Объявления не найдены"
          description="Попробуйте изменить параметры поиска или сбросить фильтры."
        />
      ) : (
        <>
          <Grid container spacing={3}>
            {properties.map((property) => (
              <Grid key={property.id} size={{ xs: 12, sm: 6, md: 4 }}>
                <PropertyCard
                  id={property.id}
                  title={property.title}
                  address={property.address}
                  pricePerDay={property.pricePerDay}
                  description={property.description}
                  imageUrl={property.imageUrl}
                />
              </Grid>
            ))}
          </Grid>

          {totalPages > 1 && (
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'center',
                mt: 5,
              }}
            >
              <Pagination
                count={totalPages}
                page={searchParams.page + 1}
                onChange={handlePageChange}
                color="primary"
                size="large"
                showFirstButton
                showLastButton
              />
            </Box>
          )}
        </>
      )}
    </PageContainer>
  );
}
