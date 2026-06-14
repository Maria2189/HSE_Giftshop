import { apiClient } from './client';
import type {
  Order,
  OrderCreateRequest,
  OrderSummary,
  Reservation,
  ReservationStatus,
} from './types';

export const reservationApi = {
  /** Создать бронь на основе текущей корзины. */
  create: async (): Promise<Reservation> => {
    const response = await apiClient.post<Reservation>('/reservations');
    return response.data;
  },

  /** Получить статус брони (для таймера). */
  getStatus: async (token: string): Promise<ReservationStatus> => {
    const response = await apiClient.get<ReservationStatus>(`/reservations/${token}`);
    return response.data;
  },

  /** Отменить бронь (отказ от оформления). */
  cancel: async (token: string): Promise<void> => {
    await apiClient.delete(`/reservations/${token}`);
  },
};

export const ordersApi = {
  /** Оформить заказ из активной брони. */
  create: async (payload: OrderCreateRequest): Promise<Order> => {
    const response = await apiClient.post<Order>('/orders', payload);
    return response.data;
  },

  /** Список моих заказов. */
  myOrders: async (): Promise<OrderSummary[]> => {
    const response = await apiClient.get<OrderSummary[]>('/me/orders');
    return response.data;
  },

  /** Детали моего заказа по id. */
  myOrderDetail: async (orderId: number): Promise<Order> => {
    const response = await apiClient.get<Order>(`/me/orders/${orderId}`);
    return response.data;
  },
};
