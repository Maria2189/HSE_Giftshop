/**
 * HTTP-клиент для общения с бэкендом.
 *
 * - Базовый URL `/api` — Vite-прокси перенаправляет на http://backend:8000
 * - Перед каждым запросом подставляется JWT-токен из localStorage
 * - При получении 401 автоматически чистим токен и редиректим на /login
 */
import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

export const TOKEN_STORAGE_KEY = 'gift_shop_access_token';

export const apiClient = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

// Перехватчик запросов — подставляем токен
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Перехватчик ответов — обработка 401
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      // Токен невалиден или истёк — чистим и кидаем на логин
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      // Не редиректим, если мы уже на странице логина (избегаем цикла)
      const path = window.location.pathname;
      if (path !== '/login' && path !== '/register') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export function setAuthToken(token: string | null) {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}
