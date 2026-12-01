export interface Property {
  id: number;
  title: string;
  description: string;
  address: string;
  pricePerDay: number;
  characteristics: Record<string, string>;
  ownerId: number;
  ownerUsername: string;
}

export interface PropertyImage {
  id: number;
  propertyId: number;
  fileName: string;
  url: string;
  uploadedAt: string;
}

export interface PropertyPageResponse {
  content: Property[];
  number: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export type PropertySort = 'NEWEST' | 'PRICE_ASC' | 'PRICE_DESC';

export interface PropertySearchParams {
  query?: string;
  minPrice?: number;
  maxPrice?: number;
  startDate?: string;
  endDate?: string;
  sort: PropertySort;
  page: number;
  size: number;
}

export interface PropertyRequest {
  title: string;
  description: string;
  address: string;
  pricePerDay: number;
  characteristics: Record<string, string>;
}

export interface PropertyWithImage extends Property {
  imageUrl: string | null;
}
