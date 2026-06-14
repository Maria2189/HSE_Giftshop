import { apiClient } from './client';
import type { Category, GiftSetDetail, GiftSetSummary } from './types';

export const catalogApi = {
  listCategories: async (): Promise<Category[]> => {
    const response = await apiClient.get<Category[]>('/catalog/categories');
    return response.data;
  },

  listSets: async (categorySlug?: string): Promise<GiftSetSummary[]> => {
    const params = categorySlug ? { category_slug: categorySlug } : undefined;
    const response = await apiClient.get<GiftSetSummary[]>('/catalog/sets', { params });
    return response.data;
  },

  getSetDetail: async (slug: string): Promise<GiftSetDetail> => {
    const response = await apiClient.get<GiftSetDetail>(`/catalog/sets/${slug}`);
    return response.data;
  },
};
