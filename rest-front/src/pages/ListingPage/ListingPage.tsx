import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import type { ChangeEvent } from 'react';
import { Alert, Avatar, Box, Divider, Grid, Pagination, Paper, Typography } from '@mui/material';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';

import { useAppSelector } from '@/app/store/hooks';

import { EmptyState } from '@/components/common/EmptyState';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { PageContainer } from '@/components/common/PageContainer';

import { ReviewCard } from '@/components/ui/ReviewCard';
import { ReviewForm } from '@/components/ui/ReviewForm';
import { PropertyBookingWidget } from '@/components/ui/PropertyBookingWidget';

import {
  getImageUrl,
  getPropertyById,
  getPropertyImages,
} from '@/features/properties/services/propertyService';

import type { Property, PropertyImage } from '@/features/properties/types/property';

import {
  createReview,
  deleteReview,
  getPropertyReviews,
} from '@/features/reviews/services/reviewService';

import type { Review, ReviewPageResponse, ReviewRequest } from '@/features/reviews/types/review';

import { getCurrentUserProfile, getPublicUserProfile } from '@/features/users/services/userService';

import type { UserProfile } from '@/features/users/types/user';

import { getApiErrorMessage } from '@/utils/getApiErrorMessage';

const REVIEWS_PAGE_SIZE = 10;

function formatPrice(value: number): string {
  return new Intl.NumberFormat('ru-RU', {
    maximumFractionDigits: 2,
  }).format(value);
}

function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Не указана';
  }

  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

function getUserFullName(user: UserProfile): string {
  const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ').trim();

  return fullName || user.username;
}

function getHttpStatus(error: unknown): number | undefined {
  if (typeof error !== 'object' || error === null || !('response' in error)) {
    return undefined;
  }

  const response = error.response;

  if (
    typeof response === 'object' &&
    response !== null &&
    'status' in response &&
    typeof response.status === 'number'
  ) {
    return response.status;
  }

  return undefined;
}

// function getReviewCreateErrorMessage(error: unknown): string {
//   const status = getHttpStatus(error);

//   switch (status) {
//     case 400:
//       return 'Не удалось опубликовать отзыв. Проверьте правильность заполнения формы.';

//     case 401:
//       return 'Для публикации отзыва необходимо войти в аккаунт.';

//     case 403:
//       return 'У вас нет прав для публикации отзыва. Оставить отзыв можно только после завершения аренды.';

//     case 404:
//       return 'Объявление не найдено. Возможно, оно было удалено.';

//     case 409:
//       return 'Не удалось опубликовать отзыв. Возможно, вы уже оставляли отзыв об этом жилье или не выполнены условия его публикации.';

//     default:
//       return getApiErrorMessage(
//         error,
//         'Не удалось опубликовать отзыв. Попробуйте ещё раз.',
//       );
//   }
// }

const getReviewCreateErrorMessage = (error: unknown): string => {
  const apiError = error as {
    response?: {
      status?: number;
      data?: unknown;
    };
    message?: string;
  };

  const status = apiError.response?.status;
  const data = apiError.response?.data;

  const messages = [
    typeof data === 'string' ? data : null,
    typeof data === 'object' && data !== null && 'message' in data ? String(data.message) : null,
    typeof data === 'object' && data !== null && 'error' in data ? String(data.error) : null,
    apiError.message,
  ].filter((message): message is string => Boolean(message));

  for (const message of messages) {
    const match = message.match(/["«](.+?)["»]/);

    if (match) {
      return match[1];
    }
  }

  if (status === 409) {
    return 'Вы уже оставили отзыв на это объявление';
  }

  if (status === 401) {
    return 'Необходимо авторизоваться';
  }

  if (status === 403) {
    return 'У вас нет прав для выполнения этого действия';
  }

  return 'Не удалось отправить отзыв';
};

export function ListingPage() {
  const { id } = useParams<{ id: string }>();

  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);

  const propertyId = Number(id);

  const isValidPropertyId = Number.isInteger(propertyId) && propertyId > 0;

  const [property, setProperty] = useState<Property | null>(null);
  const [images, setImages] = useState<PropertyImage[]>([]);
  const [owner, setOwner] = useState<UserProfile | null>(null);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);

  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewsPage, setReviewsPage] = useState<ReviewPageResponse | null>(null);

  const [selectedImage, setSelectedImage] = useState(0);
  const [reviewsPageNumber, setReviewsPageNumber] = useState(0);
  const [reviewsVersion, setReviewsVersion] = useState(0);

  const [loading, setLoading] = useState(true);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [currentUserLoading, setCurrentUserLoading] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [reviewsError, setReviewsError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const [deletingReviewId, setDeletingReviewId] = useState<number | null>(null);

  useEffect(() => {
    if (!isValidPropertyId) {
      setError('Некорректный идентификатор объявления.');
      setLoading(false);
      return;
    }

    let cancelled = false;

    async function loadProperty() {
      setLoading(true);
      setError(null);

      try {
        const propertyData = await getPropertyById(propertyId);

        if (cancelled) {
          return;
        }

        setProperty(propertyData);

        const [imagesResult, ownerResult] = await Promise.allSettled([
          getPropertyImages(propertyId),
          getPublicUserProfile(propertyData.ownerId),
        ]);

        if (cancelled) {
          return;
        }

        if (imagesResult.status === 'fulfilled') {
          setImages(imagesResult.value);
        } else {
          setImages([]);
        }

        if (ownerResult.status === 'fulfilled') {
          setOwner(ownerResult.value);
        } else {
          setOwner(null);
        }
      } catch (requestError) {
        if (cancelled) {
          return;
        }

        setError(getApiErrorMessage(requestError, 'Не удалось загрузить объявление.'));
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadProperty();

    return () => {
      cancelled = true;
    };
  }, [propertyId, isValidPropertyId]);

  useEffect(() => {
    if (!isAuthenticated) {
      setCurrentUser(null);
      setCurrentUserLoading(false);
      return;
    }

    let cancelled = false;

    async function loadCurrentUser() {
      setCurrentUser(null);
      setCurrentUserLoading(true);

      try {
        const user = await getCurrentUserProfile();

        if (!cancelled) {
          setCurrentUser(user);
        }
      } catch {
        if (!cancelled) {
          setCurrentUser(null);
        }
      } finally {
        if (!cancelled) {
          setCurrentUserLoading(false);
        }
      }
    }

    void loadCurrentUser();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  const loadReviews = useCallback(async () => {
    if (!isValidPropertyId) {
      return;
    }

    setReviewsLoading(true);
    setReviewsError(null);

    try {
      const response = await getPropertyReviews(propertyId, reviewsPageNumber, REVIEWS_PAGE_SIZE);

      setReviews(response.content);
      setReviewsPage(response);
    } catch (requestError) {
      setReviewsError(getApiErrorMessage(requestError, 'Не удалось загрузить отзывы.'));
    } finally {
      setReviewsLoading(false);
    }
  }, [propertyId, isValidPropertyId, reviewsPageNumber]);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews, reviewsVersion]);

  async function handleCreateReview(request: ReviewRequest) {
    setActionError(null);
    setActionSuccess(null);

    try {
      await createReview(propertyId, request);

      setReviewsPageNumber(0);
      setReviewsVersion((previous) => previous + 1);

      setActionSuccess('Ваш отзыв успешно опубликован.');
    } catch (requestError) {
      const message = getReviewCreateErrorMessage(requestError);
      setActionError(message);
      throw new Error(message);
    }
  }

  async function handleDeleteReview(reviewId: number) {
    const confirmed = window.confirm('Вы действительно хотите удалить этот отзыв?');

    if (!confirmed) {
      return;
    }

    setActionError(null);
    setActionSuccess(null);
    setDeletingReviewId(reviewId);

    try {
      await deleteReview(reviewId);

      if (reviews.length === 1 && reviewsPageNumber > 0) {
        setReviewsPageNumber((previous) => previous - 1);
      } else {
        setReviewsVersion((previous) => previous + 1);
      }

      setActionSuccess('Отзыв успешно удалён.');
    } catch (requestError) {
      setActionError(
        getApiErrorMessage(requestError, 'Не удалось удалить отзыв. Попробуйте ещё раз.'),
      );
    } finally {
      setDeletingReviewId(null);
    }
  }

  function handleReviewsPageChange(_event: ChangeEvent<unknown>, page: number) {
    setReviewsPageNumber(page - 1);
  }

  if (loading) {
    return (
      <PageContainer>
        <LoadingIndicator message="Загружаем объявление..." fullHeight />
      </PageContainer>
    );
  }

  if (error || !property) {
    return (
      <PageContainer>
        <ErrorMessage
          title="Не удалось открыть объявление"
          message={error || 'Объявление не найдено.'}
        />
      </PageContainer>
    );
  }

  const isOwner = currentUser !== null && currentUser.id === property.ownerId;

  const canWriteReview = isAuthenticated && currentUser !== null && !isOwner;

  const mainImage = images[selectedImage];

  return (
    <PageContainer>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" fontWeight={700} sx={{ mb: 2 }}>
          {property.title}
        </Typography>

        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            color: 'text.secondary',
          }}
        >
          <LocationOnOutlinedIcon />

          <Typography variant="body1">{property.address}</Typography>
        </Box>
      </Box>

      <Grid container spacing={4}>
        <Grid size={{ xs: 12, md: 8 }}>
          <Box sx={{ mb: 4 }}>
            {mainImage ? (
              <Box
                component="img"
                src={getImageUrl(mainImage.url)}
                alt={property.title}
                sx={{
                  display: 'block',
                  width: '100%',
                  height: 460,
                  objectFit: 'cover',
                  borderRadius: 3,
                  backgroundColor: '#EAF5FF',
                }}
              />
            ) : (
              <Box
                sx={{
                  height: 360,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: 3,
                  backgroundColor: '#EAF5FF',
                }}
              >
                <Typography color="text.secondary">Фотографии отсутствуют</Typography>
              </Box>
            )}

            {images.length > 1 && (
              <Grid container spacing={1.5} sx={{ mt: 1 }}>
                {images.map((image, index) => (
                  <Grid key={image.id} size={{ xs: 3, sm: 2 }}>
                    <Box
                      component="button"
                      type="button"
                      onClick={() => setSelectedImage(index)}
                      aria-label={`Открыть фотографию ${index + 1}`}
                      sx={{
                        display: 'block',
                        width: '100%',
                        height: 90,
                        p: 0,
                        border:
                          selectedImage === index ? '3px solid #2196F3' : '2px solid transparent',
                        borderRadius: 2,
                        overflow: 'hidden',
                        cursor: 'pointer',
                        backgroundColor: '#EAF5FF',
                      }}
                    >
                      <Box
                        component="img"
                        src={getImageUrl(image.url)}
                        alt={`Фотография ${index + 1}`}
                        sx={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                        }}
                      />
                    </Box>
                  </Grid>
                ))}
              </Grid>
            )}
          </Box>

          <Box sx={{ mb: 4 }}>
            <Typography variant="h5" fontWeight={600} sx={{ mb: 2 }}>
              Описание
            </Typography>

            <Typography
              variant="body1"
              sx={{
                whiteSpace: 'pre-wrap',
                overflowWrap: 'anywhere',
                lineHeight: 1.8,
              }}
            >
              {property.description || 'Описание отсутствует.'}
            </Typography>
          </Box>

          <Divider sx={{ my: 3 }} />

          <Box sx={{ mb: 4 }}>
            <Typography variant="h5" fontWeight={600} sx={{ mb: 2 }}>
              Характеристики жилья
            </Typography>

            {Object.keys(property.characteristics || {}).length > 0 ? (
              <Paper
                elevation={0}
                sx={{
                  border: '1px solid #E5EAF0',
                  borderRadius: 2,
                  overflow: 'hidden',
                }}
              >
                {Object.entries(property.characteristics).map(([name, value], index) => (
                  <Box
                    key={name}
                    sx={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 2,
                      px: 2,
                      py: 1.5,
                      backgroundColor: index % 2 === 0 ? '#FFFFFF' : '#F7FBFF',
                    }}
                  >
                    <Typography color="text.secondary">{name}</Typography>

                    <Typography fontWeight={500} textAlign="right">
                      {value}
                    </Typography>
                  </Box>
                ))}
              </Paper>
            ) : (
              <Typography color="text.secondary">Характеристики не указаны.</Typography>
            )}
          </Box>
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <Paper
            elevation={0}
            sx={{
              p: 3,
              mb: 3,
              border: '1px solid #E5EAF0',
              borderRadius: 3,
              position: 'sticky',
              top: 24,
            }}
          >
            <Typography variant="h4" color="primary" fontWeight={700} sx={{ mb: 1 }}>
              {formatPrice(property.pricePerDay)} ₽
            </Typography>

            <Typography color="text.secondary" sx={{ mb: 3 }}>
              за сутки
            </Typography>

            <Divider sx={{ mb: 3 }} />

            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              Владелец жилья
            </Typography>

            {owner ? (
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.5,
                }}
              >
                <Avatar sx={{ backgroundColor: '#2196F3' }}>
                  {getUserFullName(owner).charAt(0).toUpperCase()}
                </Avatar>

                <Box>
                  <Typography fontWeight={600}>{getUserFullName(owner)}</Typography>

                  <Typography variant="body2" color="text.secondary">
                    @{owner.username}
                  </Typography>
                </Box>
              </Box>
            ) : (
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1,
                }}
              >
                <PersonOutlineIcon color="action" />

                <Typography color="text.secondary">Профиль владельца недоступен</Typography>
              </Box>
            )}
          </Paper>
        </Grid>
      </Grid>

      <Box sx={{ mt: 4, mb: 4 }}>
        <PropertyBookingWidget
          propertyId={propertyId}
          pricePerDay={property.pricePerDay}
          ownerId={property.ownerId}
          currentUserId={currentUser?.id ?? null}
          isAuthenticated={isAuthenticated}
        />
      </Box>

      <Divider sx={{ my: 4 }} />

      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" fontWeight={600} sx={{ mb: 1 }}>
          Отзывы
        </Typography>

        {reviewsPage && (
          <Typography variant="body2" color="text.secondary">
            Всего отзывов: {reviewsPage.totalElements}
          </Typography>
        )}
      </Box>

      {actionError && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setActionError(null)}>
          {actionError}
        </Alert>
      )}

      {actionSuccess && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setActionSuccess(null)}>
          {actionSuccess}
        </Alert>
      )}

      {!isAuthenticated ? (
        <Alert severity="info" sx={{ mb: 4 }}>
          Чтобы оставить отзыв, необходимо войти в аккаунт.
        </Alert>
      ) : currentUserLoading ? (
        <Box sx={{ mb: 4 }}>
          <LoadingIndicator message="Загружаем профиль пользователя..." />
        </Box>
      ) : !currentUser ? (
        <Alert severity="warning" sx={{ mb: 4 }}>
          Не удалось загрузить информацию о пользователе. Попробуйте обновить страницу.
        </Alert>
      ) : isOwner ? (
        <Alert severity="info" sx={{ mb: 4 }}>
          Вы являетесь владельцем этого жилья и не можете оставлять отзывы о собственном объявлении.
        </Alert>
      ) : canWriteReview ? (
        <Box sx={{ mb: 4 }}>
          <ReviewForm onSubmit={handleCreateReview} />

          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Оставить отзыв можно после завершения аренды. Повторные отзывы об одном объявлении
            недоступны.
          </Typography>
        </Box>
      ) : null}

      {reviewsLoading ? (
        <LoadingIndicator message="Загружаем отзывы..." />
      ) : reviewsError ? (
        <ErrorMessage message={reviewsError} />
      ) : reviews.length === 0 ? (
        <EmptyState
          title="Пока нет отзывов"
          description="Здесь появятся отзывы пользователей, которые арендовали это жильё."
        />
      ) : (
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
          }}
        >
          {reviews.map((review) => (
            <ReviewCard
              key={review.id}
              review={review}
              currentUserId={currentUser?.id ?? null}
              onDelete={handleDeleteReview}
              deleting={deletingReviewId === review.id}
            />
          ))}
        </Box>
      )}

      {reviewsPage && reviewsPage.totalPages > 1 && (
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'center',
            mt: 4,
          }}
        >
          <Pagination
            count={reviewsPage.totalPages}
            page={reviewsPageNumber + 1}
            onChange={handleReviewsPageChange}
            color="primary"
            size="large"
            showFirstButton
            showLastButton
          />
        </Box>
      )}
    </PageContainer>
  );
}
