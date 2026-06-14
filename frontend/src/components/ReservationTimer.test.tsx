import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import ReservationTimer from './ReservationTimer';

describe('ReservationTimer', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('показывает оставшееся время', () => {
    // 10 минут вперёд
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
    render(<ReservationTimer expiresAt={expiresAt} onExpire={() => {}} />);
    expect(screen.getByText(/Бронь действует:/)).toBeInTheDocument();
    expect(screen.getByText(/10:00/)).toBeInTheDocument();
  });

  it('вызывает onExpire когда время вышло', () => {
    const onExpire = vi.fn();
    // Время уже истекло
    const expiredAt = new Date(Date.now() - 1000).toISOString();
    render(<ReservationTimer expiresAt={expiredAt} onExpire={onExpire} />);
    expect(onExpire).toHaveBeenCalled();
  });
});
