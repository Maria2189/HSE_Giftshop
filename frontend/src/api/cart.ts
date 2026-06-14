import { apiClient } from './client';
import type { Cart } from './types';

export const cartApi = {
  get: async (): Promise<Cart> => {
    const response = await apiClient.get<Cart>('/cart');
    return response.data;
  },

  addItem: async (giftSetId: number, quantity = 1): Promise<Cart> => {
    const response = await apiClient.post<Cart>('/cart/items', {
      gift_set_id: giftSetId,
      quantity,
    });
    return response.data;
  },

  updateQuantity: async (giftSetId: number, quantity: number): Promise<Cart> => {
    const response = await apiClient.put<Cart>(`/cart/items/${giftSetId}`, { quantity });
    return response.data;
  },

  removeItem: async (giftSetId: number): Promise<Cart> => {
    const response = await apiClient.delete<Cart>(`/cart/items/${giftSetId}`);
    return response.data;
  },

  clear: async (): Promise<void> => {
    await apiClient.delete('/cart');
  },
};
