/**
 * Типы данных, соответствующие схемам Pydantic на бэкенде.
 * Поля совпадают один-в-один со схемами в backend/app/schemas/.
 */

export type UserRole = 'customer' | 'admin' | 'owner' | 'warehouse';

export interface User {
  id: number;
  email: string;
  full_name: string;
  role: UserRole;
}

export interface AuthTokens {
  access_token: string;
  token_type: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string | null;
}

export interface GiftSetSummary {
  id: number;
  name: string;
  slug: string;
  price: string; // приходит как строка (Decimal сериализуется в строку)
  description: string | null;
  image_url: string | null;
  category_id: number;
  category_name: string;
  available: number;
}

export interface GiftSetComponent {
  name: string;
  quantity: number;
  unit: string;
}

export interface ScenarioInfo {
  title: string;
  external_url: string;
  description: string | null;
}

export interface GiftSetDetail extends Omit<GiftSetSummary, 'category_name'> {
  category_name: string;
  components: GiftSetComponent[];
  scenario: ScenarioInfo;
}

export interface CartItem {
  gift_set_id: number;
  gift_set_name: string;
  gift_set_slug: string;
  quantity: number;
  unit_price: string;
  line_total: string;
}

export interface Cart {
  items: CartItem[];
  total: string;
}

export interface ReservationItem {
  gift_set_id: number;
  gift_set_name: string;
  quantity: number;
}

export interface Reservation {
  reservation_token: string;
  expires_at: string;
  items: ReservationItem[];
}

export interface ReservationStatus extends Reservation {
  status: 'active' | 'converted' | 'cancelled' | 'expired';
  seconds_left: number;
}

export type DeliveryMethod = 'pickup' | 'sdek' | 'post' | 'courier';
export type OrderStatus =
  | 'new'
  | 'assembly'
  | 'awaiting_components'
  | 'packed'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export interface OrderCreateRequest {
  reservation_token: string;
  full_name: string;
  email: string;
  phone: string;
  delivery_address: string;
  delivery_method: DeliveryMethod;
  notes?: string;
}

export interface OrderItem {
  gift_set_id: number;
  gift_set_name: string;
  quantity: number;
  unit_price_snapshot: string;
  line_total: string;
}

export interface Order {
  id: number;
  order_number: string;
  status: OrderStatus;
  delivery_method: DeliveryMethod;
  delivery_address: string;
  total_amount: string;
  notes: string | null;
  items: OrderItem[];
  created_at: string;
}

export interface OrderSummary {
  id: number;
  order_number: string;
  status: OrderStatus;
  total_amount: string;
  items_count: number;
  created_at: string;
}
