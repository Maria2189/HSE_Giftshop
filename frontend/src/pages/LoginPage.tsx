import { useEffect, useState } from 'react';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import { Alert, Box, TextField, Typography } from '@mui/material';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import { clearError, loginUser } from '../features/auth/authSlice';
import { fetchCart } from '../features/cart/cartSlice';
import { colors, fonts } from '../theme/theme';
import ShimmerGoldButton from '../components/ui/ShimmerGoldButton';
import Eyebrow from '../components/ui/Eyebrow';

/**
 * LoginPage — split-screen вход.
 *
 * Слева — тёмная teal-секция с цитатой и декоративным «G»-медальоном.
 * Справа — белая форма с золотой верхней рамкой и ShimmerGoldButton.
 *
 * На мобильных скрывается левая колонка, остаётся только форма.
 */
export default function LoginPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const auth = useAppSelector((s) => s.auth);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const from = (location.state as { from?: string } | null)?.from || '/catalog';

  useEffect(() => {
    return () => {
      dispatch(clearError());
    };
  }, [dispatch]);

  useEffect(() => {
    if (auth.status === 'authenticated') {
      navigate(from, { replace: true });
    }
  }, [auth.status, navigate, from]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = await dispatch(loginUser({ email, password }));
    if (loginUser.fulfilled.match(result)) {
      dispatch(fetchCart());
      navigate(from, { replace: true });
    }
  };

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
        minHeight: { md: 'calc(100vh - 78px)' },
      }}
    >
      {/* === Левая колонка — атмосфера === */}
      <Box
        sx={{
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 56px',
          background: `radial-gradient(ellipse at 30% 40%, ${colors.azureDark} 0%, ${colors.azureDeep} 60%, ${colors.azureNight} 100%)`,
          color: colors.ivory,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Декоративное гало */}
        <Box
          sx={{
            position: 'absolute',
            width: 500,
            height: 500,
            borderRadius: '50%',
            background:
              'radial-gradient(circle, rgba(212, 175, 55, 0.15) 0%, transparent 60%)',
            top: '40%',
            right: '-100px',
            animation: 'float-orb 14s ease-in-out infinite',
            pointerEvents: 'none',
          }}
        />

        {/* Верх — мини-логотип + eyebrow */}
        <Box sx={{ position: 'relative', zIndex: 1 }}>
          <Eyebrow variant="light" sx={{ marginBottom: '24px' }}>
            Maison · Est. 2026
          </Eyebrow>
          <Typography
            sx={{
              fontFamily: fonts.serif,
              fontStyle: 'italic',
              fontWeight: 400,
              fontSize: '2rem',
              color: colors.goldShimmer,
            }}
          >
            Gift Shop
          </Typography>
        </Box>

        {/* Центр — цитата */}
        <Box sx={{ position: 'relative', zIndex: 1, maxWidth: '480px' }}>
          <Box
            sx={{
              fontFamily: fonts.serif,
              fontStyle: 'italic',
              fontSize: '5rem',
              lineHeight: 1,
              color: colors.gold,
              opacity: 0.5,
              marginBottom: '-30px',
            }}
          >
            «
          </Box>
          <Typography
            sx={{
              fontFamily: fonts.serif,
              fontWeight: 400,
              fontSize: '1.9rem',
              lineHeight: 1.3,
              marginBottom: '24px',
            }}
          >
            Вечер{' '}
            <Box
              component="span"
              sx={{
                fontFamily: fonts.display,
                fontStyle: 'italic',
                fontWeight: 300,
                color: colors.goldShimmer,
              }}
            >
              начинается
            </Box>{' '}
            не с подарка, а с того момента,{' '}
            <Box
              component="span"
              sx={{
                fontFamily: fonts.display,
                fontStyle: 'italic',
                fontWeight: 300,
                color: colors.goldShimmer,
              }}
            >
              когда вы вместе
            </Box>{' '}
            открываете коробку.
          </Typography>
          <Eyebrow variant="light">Философия Gift Shop</Eyebrow>
        </Box>

        {/* Низ — копирайт */}
        <Box
          sx={{
            position: 'relative',
            zIndex: 1,
            fontFamily: fonts.mono,
            fontSize: '0.7rem',
            letterSpacing: '0.2em',
            color: 'rgba(250, 247, 240, 0.4)',
            textTransform: 'uppercase',
          }}
        >
          © ДДММГГГГ · Кононетова Мария
        </Box>
      </Box>

      {/* === Правая колонка — форма === */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: { xs: '40px 24px', md: '64px 56px' },
          backgroundColor: colors.ivory,
        }}
      >
        <Box sx={{ width: '100%', maxWidth: 460 }}>
          <Eyebrow sx={{ marginBottom: '20px' }}>Личный кабинет</Eyebrow>
          <Typography
            component="h1"
            sx={{
              fontFamily: fonts.serif,
              fontWeight: 400,
              fontSize: { xs: '2.4rem', md: '3.2rem' },
              lineHeight: 1.1,
              letterSpacing: '-0.01em',
              color: colors.azureDeep,
              marginBottom: '12px',
            }}
          >
            Войдите{' '}
            <Box
              component="span"
              sx={{
                fontFamily: fonts.display,
                fontStyle: 'italic',
                fontWeight: 300,
                color: colors.goldDark,
              }}
            >
              в кабинет
            </Box>
          </Typography>
          <Typography
            sx={{
              fontFamily: fonts.display,
              fontStyle: 'italic',
              fontSize: '1.1rem',
              color: colors.textMuted,
              marginBottom: '40px',
            }}
          >
            Чтобы продолжить оформление и сохранять историю заказов
          </Typography>

          <Box
            component="form"
            onSubmit={handleSubmit}
            sx={{
              backgroundColor: colors.paper,
              border: `1px solid ${colors.cream}`,
              borderTop: `2px solid ${colors.gold}`,
              padding: { xs: '28px', md: '36px' },
            }}
          >
            <TextField
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              fullWidth
              autoFocus
              sx={{ marginBottom: '20px' }}
            />
            <TextField
              label="Пароль"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              fullWidth
              sx={{ marginBottom: '24px' }}
            />

            {auth.error && (
              <Alert severity="error" sx={{ marginBottom: '20px', fontFamily: fonts.sans }}>
                {auth.error}
              </Alert>
            )}

            <ShimmerGoldButton
              type="submit"
              disabled={auth.status === 'loading'}
              sx={{ width: '100%', marginBottom: '24px' }}
            >
              {auth.status === 'loading' ? 'Входим…' : 'Войти'}
            </ShimmerGoldButton>

            <Box
              sx={{
                textAlign: 'center',
                fontFamily: fonts.sans,
                fontSize: '0.9rem',
                color: colors.textMuted,
              }}
            >
              Нет аккаунта?{' '}
              <Box
                component={RouterLink}
                to="/register"
                sx={{
                  color: colors.azureDark,
                  textDecoration: 'none',
                  fontWeight: 500,
                  borderBottom: `1px solid ${colors.gold}`,
                  paddingBottom: '2px',
                  transition: 'color 0.3s',
                  '&:hover': { color: colors.azureDeep },
                }}
              >
                Зарегистрироваться
              </Box>
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
