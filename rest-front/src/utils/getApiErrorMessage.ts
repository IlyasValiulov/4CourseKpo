import axios from 'axios';

interface ApiErrorResponse {
  message?: string;
  detail?: string;
  error?: string;
}

export function getApiErrorMessage(error: unknown, fallbackMessage: string): string {
  if (!axios.isAxiosError<ApiErrorResponse>(error)) {
    return fallbackMessage;
  }

  const responseData = error.response?.data;

  if (typeof responseData === 'string') {
    return responseData;
  }

  if (responseData?.detail) {
    return responseData.detail;
  }

  if (responseData?.message) {
    return responseData.message;
  }

  if (responseData?.error) {
    return responseData.error;
  }

  if (error.response?.status === 401) {
    return 'Неверное имя пользователя или пароль.';
  }

  if (error.response?.status === 409) {
    return 'Пользователь с такими данными уже существует.';
  }

  if (!error.response) {
    return 'Не удалось подключиться к серверу.';
  }

  return fallbackMessage;
}
