import { apiClient } from './client';
import type {
  ComponentUsageEntry,
  ImportResult,
  RevenueSummary,
  TopSetEntry,
} from './reportsTypes';

export const reportsApi = {
  revenue: async (dateFrom?: string, dateTo?: string): Promise<RevenueSummary> => {
    const params: Record<string, string> = {};
    if (dateFrom) params.date_from = dateFrom;
    if (dateTo) params.date_to = dateTo;
    const r = await apiClient.get<RevenueSummary>('/reports/revenue', { params });
    return r.data;
  },

  topSets: async (
    dateFrom?: string,
    dateTo?: string,
    limit = 10
  ): Promise<TopSetEntry[]> => {
    const params: Record<string, string | number> = { limit };
    if (dateFrom) params.date_from = dateFrom;
    if (dateTo) params.date_to = dateTo;
    const r = await apiClient.get<TopSetEntry[]>('/reports/top-sets', { params });
    return r.data;
  },

  componentUsage: async (
    dateFrom?: string,
    dateTo?: string
  ): Promise<ComponentUsageEntry[]> => {
    const params: Record<string, string> = {};
    if (dateFrom) params.date_from = dateFrom;
    if (dateTo) params.date_to = dateTo;
    const r = await apiClient.get<ComponentUsageEntry[]>('/reports/component-usage', {
      params,
    });
    return r.data;
  },
};

export const csvApi = {
  /**
   * Скачивает CSV с компонентами.
   * Используем blob, чтобы корректно сохранить кодировку и BOM.
   */
  exportComponents: async (): Promise<void> => {
    const response = await apiClient.get('/admin/exports/components.csv', {
      responseType: 'blob',
    });
    triggerDownload(response.data, 'components.csv');
  },

  exportOrders: async (): Promise<void> => {
    const response = await apiClient.get('/admin/exports/orders.csv', {
      responseType: 'blob',
    });
    triggerDownload(response.data, 'orders.csv');
  },

  importComponents: async (file: File): Promise<ImportResult> => {
    const formData = new FormData();
    formData.append('file', file);
    const r = await apiClient.post<ImportResult>(
      '/admin/imports/components',
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      }
    );
    return r.data;
  },
};

/**
 * Запускает скачивание blob'а как файла с заданным именем.
 * Создаём временную ссылку, кликаем, удаляем — стандартный приём.
 */
function triggerDownload(blob: Blob, filename: string) {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}
