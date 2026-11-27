interface ErrorBody {
  message?: string;
  error?: string;
  errors?: { msg: string }[];
}

export class ApiError extends Error {
  readonly response: { status: number; data: ErrorBody };

  constructor(message: string, status: number, data: ErrorBody) {
    super(message);
    this.response = { status, data };
  }
}

export const getApiError = (error: unknown) => error instanceof ApiError ? error.response : undefined;

import { handleLogout } from '../utils/auth';

export const BASE_URL = (import.meta.env.VITE_API_URL || 'https://quickdb-backend.onrender.com/api').replace(/\/+$/, '');

const request = async <T>(method: string, endpoint: string, body?: unknown, params?: Record<string, string | number>) => {
  const token = localStorage.getItem('token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const config: RequestInit = {
    method,
    headers,
  };

  if (body) {
    config.body = JSON.stringify(body);
  }

  try {
    const query = new URLSearchParams();
    for (const [name, value] of Object.entries(params ?? {})) query.set(name, String(value));
    const url = `${BASE_URL}${endpoint}${query.size ? "?" + query : ""}`;
    const response = await fetch(url, config);
    const data = await response.json();

    if (!response.ok) {
      if (response.status === 401 && token && !endpoint.startsWith('/auth/') && localStorage.getItem('token') === token) {
        handleLogout();
        window.location.replace('/auth');
      }
      // Mimic axios error structure
      throw new ApiError(data.message || 'An error occurred', response.status, data);
    }

    // Mimic axios response structure
    return {
      data: data as T,
      status: response.status,
      statusText: response.statusText,
    };
  } catch (error) {
    // Re-throw if it's already formatted, otherwise format it
    if (error instanceof ApiError) {
      throw error;
    }
    // Network errors or JSON parsing errors
    const message = error instanceof Error ? error.message : 'Network request failed';
    throw new ApiError(message, 0, { message });
  }
};

const api = {
  get: <T>(endpoint: string, options?: { params: Record<string, string | number> }) => request<T>('GET', endpoint, undefined, options?.params),
  post: <T>(endpoint: string, data?: unknown) => request<T>('POST', endpoint, data),
  put: <T>(endpoint: string, data: unknown) => request<T>('PUT', endpoint, data),
  delete: <T>(endpoint: string) => request<T>('DELETE', endpoint),
};

export default api;
