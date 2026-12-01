export interface BookedDateRange {
  startDate: string;
  endDate: string;
}

export interface BookingCalendarParams {
  propertyId: number;
  fromDate: string;
  toDate: string;
}

export interface BookingDateSelection {
  startDate: string;
  endDate: string;
}

export interface CreateBookingRequest {
  startDate: string;
  endDate: string;
}

export type BookingStatus = 'ACTIVE' | 'CANCELLED';

export interface BookingResponse {
  id: number;
  propertyId: number;
  propertyTitle: string;
  renterId: number;
  renterUsername: string;
  startDate: string;
  endDate: string;
  totalPrice: number;
  status: BookingStatus;
  createdAt: string;
}

export interface BookingPageResponse {
  content: BookingResponse[];
  number: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}
