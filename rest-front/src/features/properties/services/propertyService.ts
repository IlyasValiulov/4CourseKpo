import { API_BASE_URL, apiClient } from '@/api/apiClient';

import type {
  Property,
  PropertyImage,
  PropertyPageResponse,
  PropertyRequest,
  PropertySearchParams,
} from '@/features/properties/types/property';

export async function searchProperties(
  params: PropertySearchParams,
): Promise<PropertyPageResponse> {
  const response = await apiClient.get<PropertyPageResponse>('/api/properties', { params });

  return response.data;
}

export async function getPropertyById(propertyId: number): Promise<Property> {
  const response = await apiClient.get<Property>(`/api/properties/${propertyId}`);

  return response.data;
}

export async function getMyProperties(page = 0, size = 20): Promise<PropertyPageResponse> {
  const response = await apiClient.get<PropertyPageResponse>('/api/properties/my', {
    params: { page, size },
  });

  return response.data;
}

export async function getMyArchivedProperties(page = 0, size = 20): Promise<PropertyPageResponse> {
  const response = await apiClient.get<PropertyPageResponse>('/api/properties/my/archived', {
    params: { page, size },
  });

  return response.data;
}

export async function createProperty(request: PropertyRequest): Promise<Property> {
  const response = await apiClient.post<Property>('/api/properties', request);

  return response.data;
}

export async function updateProperty(
  propertyId: number,
  request: PropertyRequest,
): Promise<Property> {
  const response = await apiClient.put<Property>(`/api/properties/${propertyId}`, request);

  return response.data;
}

export async function archiveProperty(propertyId: number): Promise<void> {
  await apiClient.delete(`/api/properties/${propertyId}`);
}

export async function getPropertyImages(propertyId: number): Promise<PropertyImage[]> {
  const response = await apiClient.get<PropertyImage[]>(`/api/properties/${propertyId}/images`);

  return response.data;
}

export async function uploadPropertyImage(propertyId: number, file: File): Promise<PropertyImage> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await apiClient.post<PropertyImage>(
    `/api/properties/${propertyId}/images`,
    formData,
    {
      headers: {
        'Content-Type': undefined,
      },
    },
  );

  return response.data;
}

export async function deletePropertyImage(imageId: number): Promise<void> {
  await apiClient.delete(`/api/images/${imageId}`);
}

export function getImageUrl(imagePath: string): string {
  return new URL(imagePath, API_BASE_URL).toString();
}
