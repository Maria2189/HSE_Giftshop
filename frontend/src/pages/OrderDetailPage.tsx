import { useEffect, useState } from 'react';
import { useParams, Link as RouterLink } from 'react-router-dom';
import { Box, Button, Container, Typography } from '@mui/material';
import { ordersApi } from '../api/orders';
import type { Order } from '../api/types';
import {
  formatDateTime,
  formatDeliveryMethod,
  formatPrice,
} from '../utils/format';
import { colors, fonts } from '../theme/theme';
import Eyebrow from '../components/ui/Eyebrow';

/**
 * OrderDetailPage — карточка одного заказа в премиум-стиле.
 *
 * Сверху breadcrumbs + большой Cormorant заголовок «Заказ ORD-XXX» с
 * статус-чипом справа. Под ним — две колонки: состав слева, доставка справа.
 * Внизу — кнопка возврата к списку.
 */

const STATUS_TOKENS: Record<string, { label: string; bg: string; color: string }> = {
  new: { label: 'Новый', bg: 'rgba(212, 175, 55, 0.12)', color: colors.goldDark },
  assembly: {
    label: 'Сборка',
    bg: 'rgba(91, 175, 181, 0.15)',
    color: colors.azureDark,
  },
  awaiting_components: {
    label: 'Ожидание компонентов',
    bg: 'rgba(201, 125, 42, 0.12)',
    color: '#9E5E1A',
  },
  packed: {
    label: 'Упакован',
    bg: 'rgba(91, 175, 181, 0.15)',
    color: colors.azureDark,
  },
  shipped: {
    label: 'Отправлен',
    bg: 'rgba(91, 175, 181, 0.15)',
    color: colors.azureDark,
  },
  delivered: {
    label: 'Доставлен',
    bg: 'rgba(91, 168, 104, 0.15)',
    color: '#347040',
  },
  cancelled: {
    label: 'Отменён',
    bg: 'rgba(28, 40, 51, 0.06)',
    color: colors.textMuted,
  },
};

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!id) return;
    const orderId = parseInt(id, 10);
    if (isNaN(orderId)) {
      setError(true);
      setLoading(false);
      return;
    }
    ordersApi
      .myOrderDetail(orderId)
      .then(setOrder)
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [id]);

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
          Загружаем заказ…
        </Typography>
      </Container>
    );
  }

  if (error || !order) {
    return (
      <Container maxWidth="lg" sx={{ paddingY: '120px', textAlign: 'center' }}>
        <Typography
          component="h2"
          sx={{
            fontFamily: fonts.serif,
            fontSize: '2.5rem',
            color: colors.azureDeep,
            marginBottom: '24px',
          }}
        >
          Заказ не найден
        </Typography>
        <Button component={RouterLink} to="/orders" variant="outlined">
          К списку заказов
        </Button>
      </Container>
    );
  }

  const tokens = STATUS_TOKENS[order.status] || STATUS_TOKENS.new;

  return (
    <Container maxWidth="lg" sx={{ paddingY: { xs: '40px', md: '80px' } }}>
      {/* Breadcrumbs */}
      <Box
        sx={{
          fontFamily: fonts.mono,
          fontSize: '0.7rem',
          letterSpacing: '0.25em',
          color: colors.textMuted,
          textTransform: 'uppercase',
          marginBottom: '40px',
        }}
      >
        <Box
          component={RouterLink}
          to="/"
          sx={{ color: 'inherit', textDecoration: 'none', '&:hover': { color: colors.azureDark } }}
        >
          Главная
        </Box>
        {' · '}
        <Box
          component={RouterLink}
          to="/orders"
          sx={{ color: 'inherit', textDecoration: 'none', '&:hover': { color: colors.azureDark } }}
        >
          Заказы
        </Box>
        {' · '}
        <Box component="span" sx={{ color: colors.azureDeep }}>
          {order.order_number}
        </Box>
      </Box>

      {/* Заголовок + статус */}
      <Box sx={{ marginBottom: '48px' }}>
        <Eyebrow sx={{ marginBottom: '20px' }}>
          Создан {formatDateTime(order.created_at)}
        </Eyebrow>
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            alignItems: { xs: 'flex-start', md: 'baseline' },
            gap: { xs: '20px', md: '24px' },
            flexWrap: 'wrap',
          }}
        >
          <Typography
            component="h1"
            sx={{
              fontFamily: fonts.serif,
              fontWeight: 400,
              fontSize: { xs: '2.2rem', md: '3.5rem' },
              lineHeight: 1.05,
              letterSpacing: '-0.01em',
              color: colors.azureDeep,
            }}
          >
            Заказ{' '}
            <Box
              component="span"
              sx={{
                fontFamily: fonts.display,
                fontStyle: 'italic',
                fontWeight: 300,
                color: colors.goldDark,
              }}
            >
              {order.order_number}
            </Box>
          </Typography>
          <Box
            sx={{
              paddingY: '8px',
              paddingX: '16px',
              backgroundColor: tokens.bg,
              color: tokens.color,
              fontFamily: fonts.mono,
              fontSize: '0.7rem',
              letterSpacing: '0.25em',
              textTransform: 'uppercase',
              alignSelf: 'center',
            }}
          >
            {tokens.label}
          </Box>
        </Box>
      </Box>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '1.4fr 1fr' },
          gap: { xs: '32px', md: '48px' },
          alignItems: 'start',
        }}
      >
        {/* === Состав заказа === */}
        <Box
          sx={{
            backgroundColor: colors.paper,
            border: `1px solid ${colors.cream}`,
            borderTop: `2px solid ${colors.gold}`,
            padding: { xs: '24px', md: '32px' },
          }}
        >
          <Eyebrow sx={{ marginBottom: '12px' }}>Что в заказе</Eyebrow>
          <Typography
            sx={{
              fontFamily: fonts.serif,
              fontWeight: 500,
              fontSize: '1.5rem',
              color: colors.azureDeep,
              marginBottom: '24px',
            }}
          >
            Состав
          </Typography>

          {order.items.map((item, idx) => (
            <Box
              key={idx}
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                paddingY: '16px',
                borderBottom:
                  idx < order.items.length - 1 ? `1px solid ${colors.cream}` : 'none',
              }}
            >
              <Box sx={{ flexGrow: 1, minWidth: 0, paddingRight: '16px' }}>
                <Typography
                  sx={{
                    fontFamily: fonts.serif,
                    fontWeight: 500,
                    fontSize: '1.05rem',
                    color: colors.azureDeep,
                    marginBottom: '4px',
                  }}
                >
                  {item.gift_set_name}
                </Typography>
                <Box
                  sx={{
                    fontFamily: fonts.mono,
                    fontSize: '0.7rem',
                    letterSpacing: '0.15em',
                    color: colors.textMuted,
                    textTransform: 'uppercase',
                  }}
                >
                  {item.quantity} × {formatPrice(item.unit_price_snapshot)}
                </Box>
              </Box>
              <Box
                sx={{
                  fontFamily: fonts.serif,
                  fontWeight: 500,
                  fontSize: '1.1rem',
                  color: colors.azureDeep,
                  whiteSpace: 'nowrap',
                }}
              >
                {formatPrice(item.line_total)}
              </Box>
            </Box>
          ))}

          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'baseline',
              marginTop: '24px',
              paddingTop: '20px',
              borderTop: `1px solid ${colors.gold}`,
            }}
          >
            <Box
              sx={{
                fontFamily: fonts.serif,
                fontWeight: 500,
                fontSize: '1.2rem',
                color: colors.azureDeep,
              }}
            >
              Итого
            </Box>
            <Box
              sx={{
                fontFamily: fonts.serif,
                fontWeight: 500,
                fontSize: '1.8rem',
                color: colors.azureDeep,
              }}
            >
              {formatPrice(order.total_amount).replace('₽', '').trim()}
              <Box
                component="span"
                sx={{
                  fontFamily: fonts.display,
                  fontStyle: 'italic',
                  fontWeight: 300,
                  color: colors.goldDark,
                  marginLeft: '6px',
                  fontSize: '0.7em',
                }}
              >
                ₽
              </Box>
            </Box>
          </Box>
        </Box>

        {/* === Доставка === */}
        <Box
          sx={{
            backgroundColor: colors.cream,
            border: `1px solid rgba(212, 175, 55, 0.3)`,
            padding: { xs: '24px', md: '32px' },
          }}
        >
          <Eyebrow sx={{ marginBottom: '12px' }}>Куда</Eyebrow>
          <Typography
            sx={{
              fontFamily: fonts.serif,
              fontWeight: 500,
              fontSize: '1.5rem',
              color: colors.azureDeep,
              marginBottom: '24px',
            }}
          >
            Доставка
          </Typography>

          <DeliveryRow label="Способ" value={formatDeliveryMethod(order.delivery_method)} />
          <DeliveryRow label="Адрес" value={order.delivery_address} />
          {order.notes && <DeliveryRow label="Комментарий" value={order.notes} />}
        </Box>
      </Box>

      <Box sx={{ marginTop: '48px' }}>
        <Button
          component={RouterLink}
          to="/orders"
          variant="outlined"
          sx={{
            fontFamily: fonts.sans,
            fontSize: '0.75rem',
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
            paddingY: '14px',
          }}
        >
          ← К списку заказов
        </Button>
      </Box>
    </Container>
  );
}

function DeliveryRow({ label, value }: { label: string; value: string }) {
  return (
    <Box sx={{ paddingY: '12px', borderBottom: `1px solid rgba(212, 175, 55, 0.2)`, '&:last-child': { borderBottom: 'none' } }}>
      <Box
        sx={{
          fontFamily: fonts.mono,
          fontSize: '0.65rem',
          letterSpacing: '0.25em',
          color: colors.textMuted,
          textTransform: 'uppercase',
          marginBottom: '6px',
        }}
      >
        {label}
      </Box>
      <Typography
        sx={{
          fontFamily: fonts.sans,
          fontSize: '0.95rem',
          color: colors.ink,
          lineHeight: 1.5,
        }}
      >
        {value}
      </Typography>
    </Box>
  );
}
