import { apiClient } from './client';
import type {
  AdminCategory,
  AdminComponent,
  AdminGiftSet,
  AdminScenario,
  AdminSupplier,
  AssemblyOrder,
  BomEntry,
  OrderAdminDetail,
  OrderAdminSummary,
  OrderHistoryEntry,
  StockMovementType,
} from './adminTypes';
import type { OrderStatus } from './types';

// ====== Категории ======
export const adminCategoriesApi = {
  list: async (): Promise<AdminCategory[]> => {
    const r = await apiClient.get<AdminCategory[]>('/catalog/categories');
    return r.data;
  },
  create: async (data: { name: string; slug: string; description?: string }) => {
    const r = await apiClient.post<AdminCategory>('/admin/categories', data);
    return r.data;
  },
  update: async (id: number, data: { name?: string; description?: string }) => {
    const r = await apiClient.put<AdminCategory>(`/admin/categories/${id}`, data);
    return r.data;
  },
  delete: async (id: number) => {
    await apiClient.delete(`/admin/categories/${id}`);
  },
};

// ====== Поставщики ======
export const adminSuppliersApi = {
  list: async (): Promise<AdminSupplier[]> => {
    const r = await apiClient.get<AdminSupplier[]>('/admin/suppliers');
    return r.data;
  },
  create: async (data: Partial<AdminSupplier> & { name: string }) => {
    const r = await apiClient.post<AdminSupplier>('/admin/suppliers', data);
    return r.data;
  },
  update: async (id: number, data: Partial<AdminSupplier>) => {
    const r = await apiClient.put<AdminSupplier>(`/admin/suppliers/${id}`, data);
    return r.data;
  },
  delete: async (id: number) => {
    await apiClient.delete(`/admin/suppliers/${id}`);
  },
};

// ====== Компоненты ======
export const adminComponentsApi = {
  list: async (): Promise<AdminComponent[]> => {
    const r = await apiClient.get<AdminComponent[]>('/admin/components');
    return r.data;
  },
  create: async (data: {
    sku: string;
    name: string;
    unit?: string;
    unit_cost: string | number;
    supplier_id?: number;
    description?: string;
  }) => {
    const r = await apiClient.post<AdminComponent>('/admin/components', data);
    return r.data;
  },
  update: async (id: number, data: Partial<AdminComponent>) => {
    const r = await apiClient.put<AdminComponent>(`/admin/components/${id}`, data);
    return r.data;
  },
  delete: async (id: number) => {
    await apiClient.delete(`/admin/components/${id}`);
  },
  registerMovement: async (data: {
    component_id: number;
    movement_type: StockMovementType;
    quantity: number;
    note?: string;
  }) => {
    const r = await apiClient.post('/admin/stock-movements', data);
    return r.data;
  },
};

// ====== Сценарии ======
export const adminScenariosApi = {
  list: async (): Promise<AdminScenario[]> => {
    const r = await apiClient.get<AdminScenario[]>('/admin/scenarios');
    return r.data;
  },
  create: async (data: {
    title: string;
    external_url: string;
    description?: string;
  }) => {
    const r = await apiClient.post<AdminScenario>('/admin/scenarios', data);
    return r.data;
  },
  update: async (id: number, data: Partial<AdminScenario>) => {
    const r = await apiClient.put<AdminScenario>(`/admin/scenarios/${id}`, data);
    return r.data;
  },
  delete: async (id: number) => {
    await apiClient.delete(`/admin/scenarios/${id}`);
  },
};

// ====== Наборы ======
export const adminSetsApi = {
  list: async (): Promise<AdminGiftSet[]> => {
    const r = await apiClient.get<AdminGiftSet[]>('/admin/sets');
    return r.data;
  },
  create: async (data: {
    name: string;
    slug: string;
    category_id: number;
    scenario_id: number;
    price: string | number;
    description?: string;
    is_published?: boolean;
  }) => {
    const r = await apiClient.post<AdminGiftSet>('/admin/sets', data);
    return r.data;
  },
  update: async (id: number, data: Partial<AdminGiftSet>) => {
    const r = await apiClient.put<AdminGiftSet>(`/admin/sets/${id}`, data);
    return r.data;
  },
  delete: async (id: number) => {
    await apiClient.delete(`/admin/sets/${id}`);
  },
  updateBom: async (id: number, components: BomEntry[]) => {
    const r = await apiClient.put<AdminGiftSet>(`/admin/sets/${id}/components`, {
      components,
    });
    return r.data;
  },
};

// ====== Заказы ======
export const adminOrdersApi = {
  list: async (params?: {
    status?: OrderStatus;
    customer_email?: string;
  }): Promise<OrderAdminSummary[]> => {
    const r = await apiClient.get<OrderAdminSummary[]>('/admin/orders', { params });
    return r.data;
  },
  detail: async (id: number): Promise<OrderAdminDetail> => {
    const r = await apiClient.get<OrderAdminDetail>(`/admin/orders/${id}`);
    return r.data;
  },
  history: async (id: number): Promise<OrderHistoryEntry[]> => {
    const r = await apiClient.get<OrderHistoryEntry[]>(`/admin/orders/${id}/history`);
    return r.data;
  },
  changeStatus: async (id: number, newStatus: OrderStatus, note?: string) => {
    const r = await apiClient.patch<OrderAdminDetail>(`/admin/orders/${id}/status`, {
      new_status: newStatus,
      note,
    });
    return r.data;
  },
};

// ====== Сборщик ======
export const warehouseApi = {
  assemblyQueue: async (): Promise<AssemblyOrder[]> => {
    const r = await apiClient.get<AssemblyOrder[]>('/warehouse/assembly');
    return r.data;
  },
  pack: async (orderId: number, note?: string) => {
    const r = await apiClient.post(`/warehouse/assembly/${orderId}/pack`, { note });
    return r.data;
  },
};
