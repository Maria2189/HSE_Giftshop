import { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Container, Typography } from '@mui/material';
import { ordersApi } from '../api/orders';
import type { OrderSummary } from '../api/types';
import { formatDateTime, formatOrderStatus, formatPrice } from '../utils/format';
import { colors, fonts } from '../theme/theme';
import Eyebrow from '../components/ui/Eyebrow';
import ShimmerGoldButton from '../components/ui/ShimmerGoldButton';

/**
 * OrdersPage — список заказов в премиум-стиле.
 *
 * Заголовок Cormorant + Eyebrow с количеством, далее карточки-строки
 * с тонкими разделителями. У каждой строки: номер заказа, дата+товаров,
 * статус-чип в моно-стиле, итоговая сумма.
 */

// Цветовые токены статусов: левая полоса карточки и текст чипа
const STATUS_TOKENS: Record<
  string,
  { label: string; bar: string; chipBg: string; chipColor: string }
> = {
  new: {
    label: 'Новый',
    bar: colors.gold,
    chipBg: 'rgba(212, 175, 55, 0.12)',
    chipColor: colors.goldDark,
  },
  assembly: {
    label: 'Сборка',
    bar: colors.azure,
    chipBg: 'rgba(91, 175, 181, 0.15)',
    chipColor: colors.azureDark,
  },
  awaiting_components: {
    label: 'Ожидание',
    bar: '#C97D2A',
    chipBg: 'rgba(201, 125, 42, 0.12)',
    chipColor: '#9E5E1A',
  },
  packed: {
    label: 'Упакован',
    bar: colors.azure,
    chipBg: 'rgba(91, 175, 181, 0.15)',
    chipColor: colors.azureDark,
  },
  shipped: {
    label: 'Отправлен',
    bar: colors.azure,
    chipBg: 'rgba(91, 175, 181, 0.15)',
    chipColor: colors.azureDark,
  },
  delivered: {
    label: 'Доставлен',
    bar: '#5BA868',
    chipBg: 'rgba(91, 168, 104, 0.15)',
    chipColor: '#347040',
  },
  cancelled: {
    label: 'Отменён',
    bar: colors.whisper,
    chipBg: 'rgba(28, 40, 51, 0.06)',
    chipColor: colors.textMuted,
  },
};

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    ordersApi
      .myOrders()
      .then(setOrders)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ paddingY: '120px', textAlign: 'center' }}>
        <Typography
          sx={{
            fontFamily: fonts.display,
            fontStyle: 'italic',
            fontSize: '1.2rem',
            color: colors.textMuted,
          }}
        >
          Загружаем историю заказов…
        </Typography>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ paddingY: { xs: '40px', md: '80px' } }}>
      {/* Заголовок */}
      <Box sx={{ marginBottom: { xs: '40px', md: '60px' } }}>
        <Eyebrow sx={{ marginBottom: '20px' }}>
          {orders.length === 0
            ? 'Личный кабинет'
            : `Всего ${orders.length} ${pluralize(orders.length, 'заказ', 'заказа', 'заказов')}`}
        </Eyebrow>
        <Typography
          component="h1"
          sx={{
            fontFamily: fonts.serif,
            fontWeight: 400,
            fontSize: { xs: '2.5rem', md: '4.2rem' },
            lineHeight: 1.05,
            letterSpacing: '-0.01em',
            color: colors.azureDeep,
          }}
        >
          Мои{' '}
          <Box
            component="span"
            sx={{
              fontFamily: fonts.display,
              fontStyle: 'italic',
              fontWeight: 300,
              color: colors.goldDark,
            }}
          >
            заказы
          </Box>
        </Typography>
      </Box>

      {orders.length === 0 ? (
        <Box
          sx={{
            paddingY: { xs: '60px', md: '100px' },
            textAlign: 'center',
            backgroundColor: colors.cream,
            border: `1px solid rgba(212, 175, 55, 0.2)`,
          }}
        >
          <Typography
            sx={{
              fontFamily: fonts.display,
              fontStyle: 'italic',
              fontSize: '1.4rem',
              color: colors.textMuted,
              marginBottom: '32px',
            }}
          >
            Здесь появится история ваших вечеров
          </Typography>
          <ShimmerGoldButton component={RouterLink} to="/catalog">
            Перейти в каталог
          </ShimmerGoldButton>
        </Box>
      ) : (
        <Box>
          {/* Шапка таблицы */}
          <Box
            sx={{
              display: { xs: 'none', md: 'grid' },
              gridTemplateColumns: '1.4fr 1fr auto auto',
              gap: '16px',
              paddingBottom: '16px',
              borderBottom: `1px solid ${colors.gold}`,
              marginBottom: '8px',
              fontFamily: fonts.mono,
              fontSize: '0.65rem',
              letterSpacing: '0.25em',
              textTransform: 'uppercase',
              color: colors.textMuted,
            }}
          >
            <span>Заказ</span>
            <span>Дата</span>
            <span style={{ minWidth: 110 }}>Статус</span>
            <span style={{ minWidth: 110, textAlign: 'right' }}>Сумма</span>
          </Box>

          {/* Строки заказов */}
          {orders.map((order, idx) => {
            const tokens = STATUS_TOKENS[order.status] || STATUS_TOKENS.new;
            return (
              <Box
                key={order.id}
                component={RouterLink}
                to={`/orders/${order.id}`}
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: '1fr', md: '1.4fr 1fr auto auto' },
                  gap: { xs: '8px', md: '16px' },
                  alignItems: 'center',
                  paddingY: '24px',
                  paddingLeft: { xs: '16px', md: '20px' },
                  paddingRight: { xs: '16px', md: '12px' },
                  textDecoration: 'none',
                  color: 'inherit',
                  borderBottom:
                    idx < orders.length - 1 ? `1px solid ${colors.cream}` : 'none',
                  borderLeft: `2px solid ${tokens.bar}`,
                  transition: 'all 0.3s ease',
                  position: 'relative',
                  '&:hover': {
                    backgroundColor: colors.cream,
                    borderLeftWidth: '4px',
                  },
                  '&:hover .arrow': {
                    transform: 'translateX(4px)',
                    opacity: 1,
                  },
                }}
              >
                {/* Номер заказа */}
                <Box>
                  <Typography
                    sx={{
                      fontFamily: fonts.serif,
                      fontWeight: 500,
                      fontSize: '1.15rem',
                      color: colors.azureDeep,
                      marginBottom: '4px',
                    }}
                  >
                    Заказ {order.order_number}
                  </Typography>
                  <Box
                    sx={{
                      display: { xs: 'flex', md: 'none' },
                      fontFamily: fonts.mono,
                      fontSize: '0.7rem',
                      letterSpacing: '0.15em',
                      color: colors.textMuted,
                      textTransform: 'uppercase',
                      marginBottom: '8px',
                    }}
                  >
                    {formatDateTime(order.created_at)} · {order.items_count}{' '}
                    {pluralize(order.items_count, 'товар', 'товара', 'товаров')}
                  </Box>
                </Box>

                {/* Дата (только на десктопе) */}
                <Box
                  sx={{
                    display: { xs: 'none', md: 'block' },
                    fontFamily: fonts.display,
                    fontStyle: 'italic',
                    fontSize: '0.95rem',
                    color: colors.textMuted,
                  }}
                >
                  {formatDateTime(order.created_at)}
                  <Box
                    sx={{
                      fontFamily: fonts.mono,
                      fontSize: '0.65rem',
                      letterSpacing: '0.15em',
                      color: colors.whisper,
                      textTransform: 'uppercase',
                      fontStyle: 'normal',
                      marginTop: '4px',
                    }}
                  >
                    {order.items_count}{' '}
                    {pluralize(order.items_count, 'товар', 'товара', 'товаров')}
                  </Box>
                </Box>

                {/* Статус */}
                <Box
                  sx={{
                    minWidth: { md: 110 },
                    paddingY: '6px',
                    paddingX: '12px',
                    backgroundColor: tokens.chipBg,
                    color: tokens.chipColor,
                    fontFamily: fonts.mono,
                    fontSize: '0.65rem',
                    letterSpacing: '0.2em',
                    textTransform: 'uppercase',
                    textAlign: 'center',
                    justifySelf: { xs: 'start', md: 'auto' },
                  }}
                >
                  {tokens.label}
                </Box>

                {/* Сумма */}
                <Box
                  sx={{
                    minWidth: { md: 110 },
                    textAlign: { xs: 'left', md: 'right' },
                    fontFamily: fonts.serif,
                    fontWeight: 500,
                    fontSize: '1.3rem',
                    color: colors.azureDeep,
                    display: 'flex',
                    alignItems: 'baseline',
                    justifyContent: { xs: 'flex-start', md: 'flex-end' },
                    gap: '8px',
                  }}
                >
                  <span>{formatPrice(order.total_amount).replace('₽', '').trim()}</span>
                  <Box
                    component="span"
                    sx={{
                      fontFamily: fonts.display,
                      fontStyle: 'italic',
                      fontWeight: 300,
                      color: colors.goldDark,
                      fontSize: '1rem',
                    }}
                  >
                    ₽
                  </Box>
                  <Box
                    component="span"
                    className="arrow"
                    sx={{
                      fontFamily: fonts.serif,
                      color: colors.azureDark,
                      opacity: 0.5,
                      transition: 'all 0.3s',
                      marginLeft: '8px',
                      fontSize: '1.1rem',
                      display: { xs: 'none', md: 'inline-block' },
                    }}
                  >
                    →
                  </Box>
                </Box>
              </Box>
            );
          })}
        </Box>
      )}
    </Container>
  );
}

/** Склонение русских числительных */
function pluralize(n: number, one: string, few: string, many: string): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return few;
  return many;
}

// Используется для перевода старых ключей статусов (если останется код,
// который зовёт formatOrderStatus): просто не задействуем здесь — сами рисуем.
void formatOrderStatus;
