/**
 * Утилиты форматирования цен и дат для русской локали.
 */

const priceFormatter = new Intl.NumberFormat('ru-RU', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/** «2490» → «2 490 ₽», «2490.50» → «2 490,50 ₽» */
export function formatPrice(value: string | number): string {
  const num = typeof value === 'string' ? parseFloat(value) : value;
  if (Number.isNaN(num)) return '—';
  // Если есть копейки — показать; если нет — округлить до целого
  const hasKopeyki = num % 1 !== 0;
  const formatted = hasKopeyki
    ? num.toLocaleString('ru-RU', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    : priceFormatter.format(num);
  return `${formatted} ₽`;
}

/** ISO datetime → «30 апреля 2026, 14:25» */
export function formatDateTime(iso: string): string {
  try {
    const date = new Date(iso);
    return date.toLocaleString('ru-RU', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

const ORDER_STATUS_LABELS: Record<string, string> = {
  new: 'Новый',
  assembly: 'В сборке',
  awaiting_components: 'Ожидание компонентов',
  packed: 'Упакован',
  shipped: 'Отправлен',
  delivered: 'Доставлен',
  cancelled: 'Отменён',
};

export function formatOrderStatus(status: string): string {
  return ORDER_STATUS_LABELS[status] || status;
}

const DELIVERY_LABELS: Record<string, string> = {
  pickup: 'Самовывоз',
  sdek: 'СДЭК',
  post: 'Почта России',
  courier: 'Курьер',
};

export function formatDeliveryMethod(method: string): string {
  return DELIVERY_LABELS[method] || method;
}
