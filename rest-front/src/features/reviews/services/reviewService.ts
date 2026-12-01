import { apiClient } from '@/api/apiClient';

import type { Review, ReviewPageResponse, ReviewRequest } from '../types/review';

export async function getPropertyReviews(
  propertyId: number,
  page = 0,
  size = 10,
): Promise<ReviewPageResponse> {
  const response = await apiClient.get<ReviewPageResponse>(
    `/api/properties/${propertyId}/reviews`,
    {
      params: {
        page,
        size,
      },
    },
  );

  return response.data;
}

export async function createReview(propertyId: number, request: ReviewRequest): Promise<Review> {
  const response = await apiClient.post<Review>(`/api/properties/${propertyId}/reviews`, request);

  return response.data;
}

export async function deleteReview(reviewId: number): Promise<void> {
  await apiClient.delete(`/api/reviews/${reviewId}`);
}
