/**
 * Типы для отчётов и CSV.
 * Соответствуют backend/app/schemas/reports.py
 */

export interface RevenueSummary {
  date_from: string; // ISO date YYYY-MM-DD
  date_to: string;
  total_revenue: string; // Decimal as string
  orders_count: number;
  average_check: string;
}

export interface TopSetEntry {
  gift_set_id: number;
  gift_set_name: string;
  units_sold: number;
  revenue: string;
}

export interface ComponentUsageEntry {
  component_id: number;
  sku: string;
  name: string;
  unit: string;
  total_used: number;
}

export interface ImportResult {
  created: number;
  skipped: number;
  errors: string[];
}
