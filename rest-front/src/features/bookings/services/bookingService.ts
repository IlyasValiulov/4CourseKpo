import { apiClient } from '@/api/apiClient';

import type {
  BookedDateRange,
  BookingCalendarParams,
  BookingPageResponse,
  BookingResponse,
  CreateBookingRequest,
} from '@/features/bookings/types/booking';

export const bookingService = {
  async getBookedDates({
    propertyId,
    fromDate,
    toDate,
  }: BookingCalendarParams): Promise<BookedDateRange[]> {
    const response = await apiClient.get<BookedDateRange[]>(
      `/api/properties/${propertyId}/bookings/calendar`,
      {
        params: {
          fromDate,
          toDate,
        },
      },
    );

    return response.data;
  },

  async createBooking(propertyId: number, request: CreateBookingRequest): Promise<BookingResponse> {
    const response = await apiClient.post<BookingResponse>(
      `/api/properties/${propertyId}/bookings`,
      request,
    );

    return response.data;
  },

  async getMyBookings(page = 0, size = 10): Promise<BookingPageResponse> {
    const response = await apiClient.get<BookingPageResponse>('/api/bookings/my', {
      params: {
        page,
        size,
      },
    });

    return response.data;
  },

  async cancelBooking(bookingId: number): Promise<void> {
    await apiClient.patch(`/api/bookings/${bookingId}/cancel`);
  },

  async getReceivedBookings(page = 0, size = 10): Promise<BookingPageResponse> {
    const response = await apiClient.get<BookingPageResponse>('/api/bookings/received', {
      params: {
        page,
        size,
      },
    });

    return response.data;
  },
};
