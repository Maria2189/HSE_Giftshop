import { apiClient } from './client';
import type { AuthTokens, User } from './types';

export const authApi = {
  /**
   * Регистрация нового покупателя.
   * Возвращает данные пользователя (без токена — нужно потом залогиниться).
   */
  register: async (email: string, password: string, fullName: string): Promise<User> => {
    const response = await apiClient.post<User>('/auth/register', {
      email,
      password,
      full_name: fullName,
    });
    return response.data;
  },

  /**
   * Вход — выдаёт JWT-токен.
   * Backend ждёт form-data (стандарт OAuth2), не JSON.
   */
  login: async (email: string, password: string): Promise<AuthTokens> => {
    const formData = new URLSearchParams();
    formData.append('username', email);
    formData.append('password', password);
    const response = await apiClient.post<AuthTokens>('/auth/login', formData, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });
    return response.data;
  },

  /** Получить данные текущего пользователя по токену. */
  me: async (): Promise<User> => {
    const response = await apiClient.get<User>('/auth/me');
    return response.data;
  },
};
