import { useEffect } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  Container,
  IconButton,
  TextField,
  Typography,
} from '@mui/material';
import { DeleteOutline } from '@mui/icons-material';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import {
  fetchCart,
  removeCartItem,
  updateCartQuantity,
} from '../features/cart/cartSlice';
import { formatPrice } from '../utils/format';
import { colors, fonts } from '../theme/theme';
import ShimmerGoldButton from '../components/ui/ShimmerGoldButton';
import Eyebrow from '../components/ui/Eyebrow';

/**
 * CartPage — корзина в стиле editorial-receipt.
 *
 * - Слева: список товаров с тонкими линиями-разделителями
 * - Справа: sticky-панель «Итого» с деталями и кнопкой ShimmerGoldButton
 * - При пустой корзине — большое серифное «Корзина пуста» с CTA в каталог
 */
export default function CartPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const cart = useAppSelector((s) => s.cart.cart);
  const loading = useAppSelector((s) => s.cart.loading);

  useEffect(() => {
    dispatch(fetchCart());
  }, [dispatch]);

  const handleQuantityChange = (giftSetId: number, value: string) => {
    const quantity = parseInt(value, 10);
    if (isNaN(quantity) || quantity < 0) return;
    if (quantity === 0) {
      dispatch(removeCartItem(giftSetId));
    } else {
      dispatch(updateCartQuantity({ giftSetId, quantity }));
    }
  };

  if (loading && !cart) {
    return (
      <Container maxWidth="lg" sx={{ paddingY: '120px', textAlign: 'center' }}>
        <Typography sx={{ fontFamily: fonts.display, fontStyle: 'italic', color: colors.textMuted }}>
          Загружаем корзину…
        </Typography>
      </Container>
    );
  }

  const items = cart?.items || [];
  const isEmpty = items.length === 0;
  const itemsCount = items.reduce((sum, it) => sum + it.quantity, 0);

  return (
    <Container maxWidth="lg" sx={{ paddingY: { xs: '40px', md: '80px' } }}>
      {/* Заголовок */}
      <Box sx={{ marginBottom: { xs: '40px', md: '60px' } }}>
        <Eyebrow sx={{ marginBottom: '20px' }}>
          {isEmpty ? 'Пока пусто' : `Шаг 1 из 2 · ${itemsCount} ${pluralize(itemsCount, 'товар', 'товара', 'товаров')}`}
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
          {isEmpty ? (
            <>
              <Box
                component="span"
                sx={{
                  fontFamily: fonts.display,
                  fontStyle: 'italic',
                  fontWeight: 300,
                  color: colors.goldDark,
                }}
              >
                Ваша{' '}
              </Box>
              корзина пуста
            </>
          ) : (
            <>
              Ваша{' '}
              <Box
                component="span"
                sx={{
                  fontFamily: fonts.display,
                  fontStyle: 'italic',
                  fontWeight: 300,
                  color: colors.goldDark,
                }}
              >
                корзина
              </Box>
            </>
          )}
        </Typography>
      </Box>

      {isEmpty ? (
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
            Загляните в каталог — там есть наборы для самых разных вечеров
          </Typography>
          <ShimmerGoldButton component={RouterLink} to="/catalog">
            Перейти в каталог
          </ShimmerGoldButton>
        </Box>
      ) : (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: '1.6fr 1fr' },
            gap: { xs: '40px', md: '64px' },
            alignItems: 'start',
          }}
        >
          {/* === Список === */}
          <Box>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: '1fr auto auto auto',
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
              <span>Набор</span>
              <span style={{ minWidth: 90, textAlign: 'center' }}>Кол-во</span>
              <span style={{ minWidth: 90, textAlign: 'right' }}>Сумма</span>
              <span style={{ width: 40 }} />
            </Box>

            {items.map((item, idx) => (
              <Box
                key={item.gift_set_id}
                sx={{
                  display: 'grid',
                  gridTemplateColumns: '1fr auto auto auto',
                  gap: '16px',
                  alignItems: 'center',
                  paddingY: '20px',
                  borderBottom:
                    idx < items.length - 1 ? `1px solid ${colors.cream}` : 'none',
                }}
              >
                {/* Название + цена за шт */}
                <Box sx={{ minWidth: 0 }}>
                  <Box
                    component={RouterLink}
                    to={`/sets/${item.gift_set_slug}`}
                    sx={{
                      fontFamily: fonts.serif,
                      fontWeight: 500,
                      fontSize: '1.15rem',
                      color: colors.azureDeep,
                      textDecoration: 'none',
                      display: 'block',
                      marginBottom: '4px',
                      '&:hover': { color: colors.azureDark },
                    }}
                  >
                    {item.gift_set_name}
                  </Box>
                  <Box
                    sx={{
                      fontFamily: fonts.mono,
                      fontSize: '0.7rem',
                      letterSpacing: '0.15em',
                      color: colors.textMuted,
                      textTransform: 'uppercase',
                    }}
                  >
                    {formatPrice(item.unit_price)} за шт
                  </Box>
                </Box>

                {/* Количество */}
                <TextField
                  type="number"
                  size="small"
                  value={item.quantity}
                  onChange={(e) => handleQuantityChange(item.gift_set_id, e.target.value)}
                  inputProps={{
                    min: 0,
                    style: { width: 50, textAlign: 'center', fontFamily: fonts.mono },
                  }}
                  sx={{ width: 90 }}
                />

                {/* Сумма */}
                <Box
                  sx={{
                    minWidth: 90,
                    textAlign: 'right',
                    fontFamily: fonts.serif,
                    fontWeight: 500,
                    fontSize: '1.2rem',
                    color: colors.azureDeep,
                  }}
                >
                  {formatPrice(item.line_total).replace('₽', '').trim()}
                  <Box
                    component="span"
                    sx={{
                      fontFamily: fonts.display,
                      fontStyle: 'italic',
                      fontWeight: 300,
                      color: colors.goldDark,
                      marginLeft: '4px',
                    }}
                  >
                    ₽
                  </Box>
                </Box>

                {/* Удалить */}
                <IconButton
                  onClick={() => dispatch(removeCartItem(item.gift_set_id))}
                  aria-label="Удалить"
                  size="small"
                  sx={{
                    color: colors.textMuted,
                    transition: 'color 0.3s',
                    '&:hover': { color: colors.azureDeep },
                  }}
                >
                  <DeleteOutline fontSize="small" />
                </IconButton>
              </Box>
            ))}
          </Box>

          {/* === Sticky сводка === */}
          <Box
            sx={{
              backgroundColor: colors.paper,
              border: `1px solid ${colors.cream}`,
              borderTop: `2px solid ${colors.gold}`,
              padding: { xs: '24px', md: '32px' },
              position: { md: 'sticky' },
              top: { md: '100px' },
            }}
          >
            <Eyebrow sx={{ marginBottom: '20px' }}>Сводка</Eyebrow>
            <Typography
              sx={{
                fontFamily: fonts.serif,
                fontWeight: 500,
                fontSize: '1.5rem',
                color: colors.azureDeep,
                marginBottom: '24px',
              }}
            >
              Ваш заказ
            </Typography>

            <Box
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                paddingY: '12px',
              }}
            >
              <Box sx={{ fontFamily: fonts.sans, color: colors.textMuted }}>
                {itemsCount} {pluralize(itemsCount, 'товар', 'товара', 'товаров')}
              </Box>
              <Box sx={{ fontFamily: fonts.serif, fontWeight: 500, color: colors.ink }}>
                {formatPrice(cart!.total)}
              </Box>
            </Box>

            <Box
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                paddingY: '12px',
                borderBottom: `1px solid ${colors.cream}`,
              }}
            >
              <Box sx={{ fontFamily: fonts.sans, color: colors.textMuted }}>Доставка</Box>
              <Box
                sx={{
                  fontFamily: fonts.display,
                  fontStyle: 'italic',
                  color: colors.goldDark,
                }}
              >
                на следующем шаге
              </Box>
            </Box>

            <Box
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                paddingY: '24px',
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
                  fontSize: '2rem',
                  color: colors.azureDeep,
                }}
              >
                {formatPrice(cart!.total).replace('₽', '').trim()}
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

            <ShimmerGoldButton
              onClick={() => navigate('/checkout')}
              sx={{ width: '100%', marginBottom: '12px' }}
            >
              Оформить заказ
            </ShimmerGoldButton>

            <Button
              component={RouterLink}
              to="/catalog"
              variant="outlined"
              fullWidth
              sx={{
                paddingY: '14px',
                fontFamily: fonts.sans,
                fontSize: '0.75rem',
                letterSpacing: '0.18em',
                textTransform: 'uppercase',
              }}
            >
              Продолжить покупки
            </Button>
          </Box>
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
