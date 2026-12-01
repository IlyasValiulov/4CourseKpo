export interface Review {
  id: number;
  propertyId: number;
  userId: number;
  username: string;
  text: string;
  rating: number;
  createdAt: string;
}

export interface ReviewRequest {
  text: string;
  rating: number;
}

export interface ReviewPageResponse {
  content: Review[];
  number: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}
