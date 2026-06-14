import { describe, it, expect } from 'vitest';
import {
  formatPrice,
  formatOrderStatus,
  formatDeliveryMethod,
} from './format';

describe('formatPrice', () => {
  it('форматирует целое число с разделителями тысяч', () => {
    // Intl.NumberFormat в ru-RU использует non-breaking space как разделитель
    expect(formatPrice('2490')).toMatch(/2.490 ₽/);
  });

  it('сохраняет копейки если они есть', () => {
    expect(formatPrice('100.50')).toMatch(/100,50 ₽/);
  });

  it('обрабатывает число без копеек', () => {
    expect(formatPrice(7470)).toMatch(/7.470 ₽/);
  });

  it('возвращает прочерк для некорректных значений', () => {
    expect(formatPrice('abc')).toBe('—');
  });
});

describe('formatOrderStatus', () => {
  it('переводит статусы на русский', () => {
    expect(formatOrderStatus('new')).toBe('Новый');
    expect(formatOrderStatus('assembly')).toBe('В сборке');
    expect(formatOrderStatus('delivered')).toBe('Доставлен');
    expect(formatOrderStatus('cancelled')).toBe('Отменён');
  });

  it('возвращает оригинал для неизвестного статуса', () => {
    expect(formatOrderStatus('unknown')).toBe('unknown');
  });
});

describe('formatDeliveryMethod', () => {
  it('переводит способы доставки', () => {
    expect(formatDeliveryMethod('sdek')).toBe('СДЭК');
    expect(formatDeliveryMethod('pickup')).toBe('Самовывоз');
  });
});
