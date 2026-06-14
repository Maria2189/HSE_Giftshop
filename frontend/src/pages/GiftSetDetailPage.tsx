import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link as RouterLink } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Container,
  Snackbar,
  Typography,
} from '@mui/material';
import { catalogApi } from '../api/catalog';
import type { GiftSetDetail } from '../api/types';
import PremiumPlaceholder from '../components/ui/PremiumPlaceholder';
import ShimmerGoldButton from '../components/ui/ShimmerGoldButton';
import Eyebrow from '../components/ui/Eyebrow';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import { addToCart } from '../features/cart/cartSlice';
import { formatPrice } from '../utils/format';
import { colors, fonts } from '../theme/theme';

/**
 * Страница детального набора в премиум-стиле.
 *
 * Слева: большая картинка/placeholder с тематическим фоном.
 * Справа: категория-метка + большой Cormorant-заголовок + описание +
 *         цена с золотым ₽ + кнопка ShimmerGoldButton + состав + сценарий.
 *
 * Состав и сценарий разделены тонкими золотыми линиями.
 */
export default function GiftSetDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const auth = useAppSelector((s) => s.auth);

  const [set, setSet] = useState<GiftSetDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [snackbar, setSnackbar] = useState<{ message: string; severity: 'success' | 'error' } | null>(null);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    catalogApi
      .getSetDetail(slug)
      .then(setSet)
      .catch(() => setSet(null))
      .finally(() => setLoading(false));
  }, [slug]);

  const handleAddToCart = async () => {
    if (!set) return;
    if (auth.status !== 'authenticated') {
      navigate('/login', { state: { from: `/sets/${set.slug}` } });
      return;
    }
    setAdding(true);
    try {
      await dispatch(addToCart({ giftSetId: set.id, quantity: 1 })).unwrap();
      setSnackbar({ message: 'Добавлено в корзину', severity: 'success' });
    } catch {
      setSnackbar({ message: 'Не удалось добавить в корзину', severity: 'error' });
    } finally {
      setAdding(false);
    }
  };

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
          Загружаем набор…
        </Typography>
      </Container>
    );
  }

  if (!set) {
    return (
      <Container maxWidth="lg" sx={{ paddingY: '120px', textAlign: 'center' }}>
        <Typography variant="h2" sx={{ marginBottom: '16px', color: colors.azureDeep }}>
          Набор не найден
        </Typography>
        <Button component={RouterLink} to="/catalog" variant="outlined" sx={{ marginTop: '16px' }}>
          Вернуться в каталог
        </Button>
      </Container>
    );
  }

  const categoryType = guessCategoryType(set.category_name);

  return (
    <Container maxWidth="lg" sx={{ paddingY: { xs: '40px', md: '80px' } }}>
      {/* Хлебные крошки */}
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
          to="/catalog"
          sx={{ color: 'inherit', textDecoration: 'none', '&:hover': { color: colors.azureDark } }}
        >
          Каталог
        </Box>
        {' · '}
        <Box component="span" sx={{ color: colors.azureDeep }}>
          {set.name}
        </Box>
      </Box>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '1.1fr 1fr' },
          gap: { xs: '40px', md: '64px' },
        }}
      >
        {/* === Картинка === */}
        <Box
          sx={{
            position: { md: 'sticky' },
            top: { md: '100px' },
            alignSelf: 'start',
          }}
        >
          {set.image_url ? (
            <Box
              sx={{
                aspectRatio: '4 / 5',
                width: '100%',
                backgroundImage: `url(${set.image_url})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                border: `1px solid ${colors.cream}`,
              }}
            />
          ) : (
            <Box sx={{ aspectRatio: '4 / 5', width: '100%' }}>
              <PremiumPlaceholder
                name={set.name}
                categorySlug={categoryType}
                height="100%"
                meta={`№ ${set.id.toString().padStart(2, '0')} / ${set.category_name}`}
              />
            </Box>
          )}
        </Box>

        {/* === Описание === */}
        <Box>
          {/* Категория */}
          <Eyebrow sx={{ marginBottom: '20px' }}>{set.category_name}</Eyebrow>

          {/* Заголовок */}
          <Typography
            component="h1"
            sx={{
              fontFamily: fonts.serif,
              fontWeight: 400,
              fontSize: { xs: '2.2rem', md: '3.5rem' },
              lineHeight: 1.05,
              letterSpacing: '-0.01em',
              color: colors.azureDeep,
              marginBottom: '24px',
            }}
          >
            {set.name}
          </Typography>

          {/* Описание */}
          {set.description && (
            <Typography
              sx={{
                fontFamily: fonts.display,
                fontStyle: 'italic',
                fontWeight: 300,
                fontSize: '1.15rem',
                lineHeight: 1.6,
                color: colors.textMuted,
                marginBottom: '36px',
              }}
            >
              {set.description}
            </Typography>
          )}

          {/* Цена + наличие */}
          <Box
            sx={{
              display: 'flex',
              alignItems: 'baseline',
              justifyContent: 'space-between',
              paddingBottom: '24px',
              marginBottom: '32px',
              borderBottom: `1px solid rgba(212, 175, 55, 0.3)`,
            }}
          >
            <Box
              sx={{
                fontFamily: fonts.serif,
                fontWeight: 500,
                fontSize: { xs: '2rem', md: '2.8rem' },
                color: colors.azureDeep,
                lineHeight: 1,
              }}
            >
              {formatPrice(set.price).replace('₽', '').trim()}
              <Box
                component="span"
                sx={{
                  fontFamily: fonts.display,
                  fontStyle: 'italic',
                  fontWeight: 300,
                  fontSize: '0.7em',
                  color: colors.goldDark,
                  marginLeft: '8px',
                }}
              >
                ₽
              </Box>
            </Box>
            <Box
              sx={{
                fontFamily: fonts.mono,
                fontSize: '0.7rem',
                letterSpacing: '0.2em',
                color: set.available > 0 ? colors.azureDark : colors.textMuted,
                textTransform: 'uppercase',
              }}
            >
              {set.available > 0 ? `· ${set.available} в наличии` : '· нет в наличии'}
            </Box>
          </Box>

          {/* CTA */}
          <ShimmerGoldButton
            onClick={handleAddToCart}
            disabled={set.available === 0 || adding}
            sx={{ width: '100%', marginBottom: '48px' }}
          >
            {adding ? 'Добавляется…' : 'Добавить в корзину'}
          </ShimmerGoldButton>

          {/* Состав */}
          <DetailSection title="Состав" eyebrow="Что входит">
            <Box component="ul" sx={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {set.components.map((c, idx) => (
                <Box
                  key={idx}
                  component="li"
                  sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    paddingY: '14px',
                    borderBottom:
                      idx < set.components.length - 1
                        ? `1px solid ${colors.cream}`
                        : 'none',
                  }}
                >
                  <Box
                    sx={{
                      fontFamily: fonts.sans,
                      fontWeight: 400,
                      fontSize: '1rem',
                      color: colors.ink,
                    }}
                  >
                    {c.name}
                  </Box>
                  <Box
                    sx={{
                      fontFamily: fonts.mono,
                      fontSize: '0.75rem',
                      letterSpacing: '0.15em',
                      color: colors.goldDark,
                      textTransform: 'uppercase',
                    }}
                  >
                    {c.quantity} {c.unit}
                  </Box>
                </Box>
              ))}
            </Box>
          </DetailSection>

          {/* Сценарий */}
          <DetailSection title="Цифровой сценарий" eyebrow="Атмосфера вечера">
            <Typography
              sx={{
                fontFamily: fonts.serif,
                fontWeight: 500,
                fontSize: '1.4rem',
                color: colors.azureDark,
                marginBottom: '12px',
              }}
            >
              {set.scenario.title}
            </Typography>
            {set.scenario.description && (
              <Typography
                sx={{
                  fontFamily: fonts.display,
                  fontStyle: 'italic',
                  fontWeight: 300,
                  fontSize: '1.05rem',
                  lineHeight: 1.6,
                  color: colors.textMuted,
                  marginBottom: '16px',
                }}
              >
                {set.scenario.description}
              </Typography>
            )}
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                fontFamily: fonts.mono,
                fontSize: '0.7rem',
                letterSpacing: '0.2em',
                textTransform: 'uppercase',
                color: colors.azureDeep,
                paddingY: '12px',
                paddingX: '16px',
                backgroundColor: 'rgba(91, 175, 181, 0.08)',
                border: `1px solid rgba(91, 175, 181, 0.2)`,
              }}
            >
              <Box
                component="svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                sx={{ width: 14, height: 14 }}
              >
                <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
              </Box>
              Доступ к сценарию — после оформления заказа
            </Box>
          </DetailSection>
        </Box>
      </Box>

      <Snackbar
        open={Boolean(snackbar)}
        autoHideDuration={3000}
        onClose={() => setSnackbar(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        {snackbar ? (
          <Alert
            severity={snackbar.severity}
            onClose={() => setSnackbar(null)}
            sx={{
              fontFamily: fonts.sans,
              border: `1px solid ${colors.gold}`,
            }}
          >
            {snackbar.message}
          </Alert>
        ) : undefined}
      </Snackbar>
    </Container>
  );
}

// ============== Подкомпоненты ==============

function DetailSection({
  title,
  eyebrow,
  children,
}: {
  title: string;
  eyebrow: string;
  children: React.ReactNode;
}) {
  return (
    <Box sx={{ marginBottom: '40px' }}>
      <Eyebrow sx={{ marginBottom: '12px' }}>{eyebrow}</Eyebrow>
      <Typography
        sx={{
          fontFamily: fonts.serif,
          fontWeight: 500,
          fontSize: '1.5rem',
          color: colors.azureDeep,
          marginBottom: '20px',
        }}
      >
        {title}
      </Typography>
      {children}
    </Box>
  );
}

function guessCategoryType(name: string): 'cinema' | 'dinner' | 'games' {
  const s = name.toLowerCase();
  if (s.includes('кино') || s.includes('cinema')) return 'cinema';
  if (s.includes('роман') || s.includes('ужин') || s.includes('dinner')) return 'dinner';
  return 'games';
}
