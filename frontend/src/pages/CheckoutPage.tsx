/**
 * CheckoutPage — оформление заказа в премиум-стиле.
 *
 * Слева: форма доставки (двухколоночные поля где можно),
 *        под формой — таймер брони и кнопка ShimmerGoldButton.
 * Справа: sticky-сводка заказа со списком товаров и общей суммой.
 *
 * Логика брони и отправки заказа сохранена 1-в-1 с оригиналом.
 */
import { useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Container,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Typography,
} from '@mui/material';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import {
  cancelReservation,
  clearReservation,
  createReservation,
  markExpired,
} from '../features/reservation/reservationSlice';
import { fetchCart } from '../features/cart/cartSlice';
import { ordersApi } from '../api/orders';
import type { DeliveryMethod } from '../api/types';
import ReservationTimer from '../components/ReservationTimer';
import { formatPrice } from '../utils/format';
import { colors, fonts } from '../theme/theme';
import ShimmerGoldButton from '../components/ui/ShimmerGoldButton';
import Eyebrow from '../components/ui/Eyebrow';

interface FormState {
  fullName: string;
  email: string;
  phone: string;
  deliveryAddress: string;
  deliveryMethod: DeliveryMethod;
  notes: string;
}

export default function CheckoutPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const cart = useAppSelector((s) => s.cart.cart);
  const reservation = useAppSelector((s) => s.reservation.current);
  const reservationError = useAppSelector((s) => s.reservation.error);
  const user = useAppSelector((s) => s.auth.user);

  const [form, setForm] = useState<FormState>({
    fullName: user?.full_name || '',
    email: user?.email || '',
    phone: '',
    deliveryAddress: '',
    deliveryMethod: 'sdek',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    dispatch(fetchCart());
  }, [dispatch]);

  useEffect(() => {
    if (cart && cart.items.length > 0 && !reservation) {
      dispatch(createReservation());
    }
  }, [cart, reservation, dispatch]);

  const handleChange =
    (field: keyof FormState) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | { value: unknown }>) => {
      setForm({ ...form, [field]: e.target.value as string });
    };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reservation) {
      setSubmitError('Активная бронь не найдена. Пожалуйста, начните заново.');
      return;
    }
    setSubmitting(true);
    setSubmitError(null);

    try {
      const order = await ordersApi.create({
        reservation_token: reservation.reservation_token,
        full_name: form.fullName,
        email: form.email,
        phone: form.phone,
        delivery_address: form.deliveryAddress,
        delivery_method: form.deliveryMethod,
        notes: form.notes || undefined,
      });
      dispatch(clearReservation());
      dispatch(fetchCart());
      navigate(`/orders/${order.id}`);
    } catch (err: any) {
      const detail = err?.response?.data?.detail;
      setSubmitError(
        typeof detail === 'string'
          ? detail
          : 'Не удалось оформить заказ. Попробуйте ещё раз.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelReservation = async () => {
    if (reservation) {
      await dispatch(cancelReservation(reservation.reservation_token));
      navigate('/cart');
    }
  };

  // === Граничные случаи ===
  if (reservationError) {
    return (
      <Container maxWidth="md" sx={{ paddingY: '80px' }}>
        <Alert
          severity="warning"
          sx={{ marginBottom: '24px', fontFamily: fonts.sans, border: `1px solid ${colors.gold}` }}
        >
          {reservationError}
        </Alert>
        <Button component={RouterLink} to="/cart" variant="contained">
          Вернуться в корзину
        </Button>
      </Container>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <Container maxWidth="md" sx={{ paddingY: '80px', textAlign: 'center' }}>
        <Typography
          component="h2"
          sx={{
            fontFamily: fonts.serif,
            fontSize: '2.2rem',
            color: colors.azureDeep,
            marginBottom: '24px',
          }}
        >
          Корзина пуста
        </Typography>
        <ShimmerGoldButton component={RouterLink} to="/catalog">
          В каталог
        </ShimmerGoldButton>
      </Container>
    );
  }

  if (!reservation) {
    return (
      <Container maxWidth="md" sx={{ paddingY: '120px', textAlign: 'center' }}>
        <Typography
          sx={{
            fontFamily: fonts.display,
            fontStyle: 'italic',
            fontSize: '1.2rem',
            color: colors.textMuted,
          }}
        >
          Бронируем для вас наборы…
        </Typography>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ paddingY: { xs: '40px', md: '80px' } }}>
      {/* Заголовок */}
      <Box sx={{ marginBottom: '40px' }}>
        <Eyebrow sx={{ marginBottom: '20px' }}>Шаг 2 из 2 · Доставка</Eyebrow>
        <Typography
          component="h1"
          sx={{
            fontFamily: fonts.serif,
            fontWeight: 400,
            fontSize: { xs: '2.5rem', md: '4.2rem' },
            lineHeight: 1.05,
            letterSpacing: '-0.01em',
            color: colors.azureDeep,
            marginBottom: '16px',
          }}
        >
          Оформление{' '}
          <Box
            component="span"
            sx={{
              fontFamily: fonts.display,
              fontStyle: 'italic',
              fontWeight: 300,
              color: colors.goldDark,
            }}
          >
            заказа
          </Box>
        </Typography>
        <Typography
          sx={{
            fontFamily: fonts.display,
            fontStyle: 'italic',
            color: colors.textMuted,
            fontSize: '1.1rem',
          }}
        >
          Наборы забронированы. Завершите оформление до истечения времени.
        </Typography>
      </Box>

      {/* Таймер */}
      <Box sx={{ marginBottom: '40px' }}>
        <ReservationTimer
          expiresAt={reservation.expires_at}
          onExpire={() => dispatch(markExpired())}
        />
      </Box>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '1.4fr 1fr' },
          gap: { xs: '40px', md: '64px' },
          alignItems: 'start',
        }}
      >
        {/* === Форма === */}
        <Box
          component="form"
          onSubmit={handleSubmit}
          sx={{
            backgroundColor: colors.paper,
            border: `1px solid ${colors.cream}`,
            borderTop: `2px solid ${colors.gold}`,
            padding: { xs: '28px', md: '40px' },
          }}
        >
          <Eyebrow sx={{ marginBottom: '12px' }}>Контактные данные</Eyebrow>
          <Typography
            sx={{
              fontFamily: fonts.serif,
              fontWeight: 500,
              fontSize: '1.5rem',
              color: colors.azureDeep,
              marginBottom: '28px',
            }}
          >
            Информация для доставки
          </Typography>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
              gap: '20px',
              marginBottom: '20px',
            }}
          >
            <TextField
              label="ФИО получателя"
              value={form.fullName}
              onChange={handleChange('fullName')}
              required
              fullWidth
            />
            <TextField
              label="Телефон"
              value={form.phone}
              onChange={handleChange('phone')}
              required
              placeholder="+7 999 000 00 00"
              fullWidth
            />
          </Box>

          <TextField
            label="Email"
            type="email"
            value={form.email}
            onChange={handleChange('email')}
            required
            fullWidth
            sx={{ marginBottom: '20px' }}
          />

          <TextField
            label="Адрес доставки"
            value={form.deliveryAddress}
            onChange={handleChange('deliveryAddress')}
            required
            multiline
            rows={2}
            fullWidth
            sx={{ marginBottom: '20px' }}
          />

          <FormControl fullWidth sx={{ marginBottom: '20px' }}>
            <InputLabel>Способ доставки</InputLabel>
            <Select
              value={form.deliveryMethod}
              label="Способ доставки"
              onChange={(e) =>
                setForm({ ...form, deliveryMethod: e.target.value as DeliveryMethod })
              }
            >
              <MenuItem value="pickup">Самовывоз</MenuItem>
              <MenuItem value="sdek">СДЭК</MenuItem>
              <MenuItem value="post">Почта России</MenuItem>
              <MenuItem value="courier">Курьер</MenuItem>
            </Select>
          </FormControl>

          <TextField
            label="Комментарий (опционально)"
            value={form.notes}
            onChange={handleChange('notes')}
            multiline
            rows={2}
            fullWidth
            sx={{ marginBottom: '24px' }}
          />

          {submitError && (
            <Alert severity="error" sx={{ marginBottom: '20px', fontFamily: fonts.sans }}>
              {submitError}
            </Alert>
          )}

          <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: '16px' }}>
            <ShimmerGoldButton type="submit" disabled={submitting} sx={{ flexGrow: 1 }}>
              {submitting ? 'Оформляется…' : 'Подтвердить заказ'}
            </ShimmerGoldButton>
            <Button
              variant="outlined"
              onClick={handleCancelReservation}
              disabled={submitting}
              sx={{
                fontFamily: fonts.sans,
                fontSize: '0.75rem',
                letterSpacing: '0.18em',
                textTransform: 'uppercase',
                paddingY: '14px',
              }}
            >
              Отменить бронь
            </Button>
          </Box>
        </Box>

        {/* === Сводка === */}
        <Box
          sx={{
            backgroundColor: colors.cream,
            border: `1px solid rgba(212, 175, 55, 0.3)`,
            padding: { xs: '24px', md: '32px' },
            position: { md: 'sticky' },
            top: { md: '100px' },
          }}
        >
          <Eyebrow sx={{ marginBottom: '12px' }}>Ваш заказ</Eyebrow>
          <Typography
            sx={{
              fontFamily: fonts.serif,
              fontWeight: 500,
              fontSize: '1.5rem',
              color: colors.azureDeep,
              marginBottom: '24px',
            }}
          >
            Сводка
          </Typography>

          <Box>
            {cart.items.map((item, idx) => (
              <Box
                key={item.gift_set_id}
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  paddingY: '14px',
                  borderBottom:
                    idx < cart.items.length - 1
                      ? `1px solid rgba(212, 175, 55, 0.2)`
                      : 'none',
                }}
              >
                <Box sx={{ flexGrow: 1, minWidth: 0, paddingRight: '12px' }}>
                  <Box
                    sx={{
                      fontFamily: fonts.serif,
                      fontWeight: 500,
                      fontSize: '0.95rem',
                      color: colors.ink,
                      marginBottom: '2px',
                    }}
                  >
                    {item.gift_set_name}
                  </Box>
                  <Box
                    sx={{
                      fontFamily: fonts.mono,
                      fontSize: '0.65rem',
                      letterSpacing: '0.15em',
                      color: colors.textMuted,
                      textTransform: 'uppercase',
                    }}
                  >
                    × {item.quantity}
                  </Box>
                </Box>
                <Box
                  sx={{
                    fontFamily: fonts.serif,
                    fontWeight: 500,
                    color: colors.azureDeep,
                    fontSize: '1rem',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {formatPrice(item.line_total)}
                </Box>
              </Box>
            ))}
          </Box>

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
              {formatPrice(cart.total).replace('₽', '').trim()}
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
      </Box>
    </Container>
  );
}
