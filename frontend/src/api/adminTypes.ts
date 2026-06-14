/**
 * Типы для админских эндпоинтов.
 * Соответствуют backend/app/schemas/admin.py
 */
import type { DeliveryMethod, OrderStatus } from './types';

export type StockMovementType = 'incoming' | 'outgoing' | 'adjustment';

export interface AdminCategory {
  id: number;
  name: string;
  slug: string;
  description: string | null;
}

export interface AdminSupplier {
  id: number;
  name: string;
  contact_email: string | null;
  contact_phone: string | null;
  notes: string | null;
}

export interface AdminComponent {
  id: number;
  sku: string;
  name: string;
  unit: string;
  unit_cost: string;
  supplier_id: number | null;
  description: string | null;
  current_stock: number;
}

export interface AdminScenario {
  id: number;
  title: string;
  external_url: string;
  description: string | null;
}

export interface BomEntry {
  component_id: number;
  quantity: number;
}

export interface AdminGiftSet {
  id: number;
  name: string;
  slug: string;
  category_id: number;
  scenario_id: number;
  price: string;
  description: string | null;
  image_url: string | null;
  is_published: boolean;
  components: BomEntry[];
}

export interface OrderAdminCustomer {
  full_name: string;
  email: string;
  phone: string;
  user_id: number | null;
}

export interface OrderAdminItem {
  gift_set_id: number;
  gift_set_name: string;
  quantity: number;
  unit_price_snapshot: string;
  line_total: string;
}

export interface OrderAdminDetail {
  id: number;
  order_number: string;
  status: OrderStatus;
  delivery_method: DeliveryMethod;
  delivery_address: string;
  total_amount: string;
  notes: string | null;
  customer: OrderAdminCustomer;
  items: OrderAdminItem[];
  created_at: string;
}

export interface OrderAdminSummary {
  id: number;
  order_number: string;
  status: OrderStatus;
  customer_name: string;
  customer_email: string;
  total_amount: string;
  items_count: number;
  created_at: string;
}

export interface OrderHistoryEntry {
  status: OrderStatus;
  changed_by_user_id: number | null;
  changed_by_name: string | null;
  note: string | null;
  created_at: string;
}

// Для интерфейса сборщика
export interface AssemblyOrderItem {
  gift_set_id: number;
  gift_set_name: string;
  quantity: number;
}

export interface AssemblyOrder {
  id: number;
  order_number: string;
  status: OrderStatus;
  items: AssemblyOrderItem[];
  delivery_address: string;
  notes: string | null;
}
