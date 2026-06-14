import { useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { Alert, Box, TextField, Typography } from '@mui/material';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import { clearError, registerUser } from '../features/auth/authSlice';
import { fetchCart } from '../features/cart/cartSlice';
import { colors, fonts } from '../theme/theme';
import ShimmerGoldButton from '../components/ui/ShimmerGoldButton';
import Eyebrow from '../components/ui/Eyebrow';

/**
 * RegisterPage — регистрация в split-screen стиле, симметрично логину.
 *
 * Левая колонка: тёмная teal с другой цитатой про «приглашение».
 * Правая: форма с тремя полями (имя, email, пароль) и ShimmerGoldButton.
 */
export default function RegisterPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const auth = useAppSelector((s) => s.auth);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    return () => {
      dispatch(clearError());
    };
  }, [dispatch]);

  useEffect(() => {
    if (auth.status === 'authenticated') {
      navigate('/catalog', { replace: true });
    }
  }, [auth.status, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const result = await dispatch(registerUser({ email, password, fullName }));
    setSubmitting(false);
    if (registerUser.fulfilled.match(result)) {
      dispatch(fetchCart());
      navigate('/catalog', { replace: true });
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
      {/* === Левая колонка === */}
      <Box
        sx={{
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 56px',
          background: `radial-gradient(ellipse at 70% 60%, ${colors.azureDark} 0%, ${colors.azureDeep} 60%, ${colors.azureNight} 100%)`,
          color: colors.ivory,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <Box
          sx={{
            position: 'absolute',
            width: 500,
            height: 500,
            borderRadius: '50%',
            background:
              'radial-gradient(circle, rgba(212, 175, 55, 0.15) 0%, transparent 60%)',
            top: '20%',
            left: '-100px',
            animation: 'float-orb 14s ease-in-out infinite reverse',
            pointerEvents: 'none',
          }}
        />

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
            Регистрация — это{' '}
            <Box
              component="span"
              sx={{
                fontFamily: fonts.display,
                fontStyle: 'italic',
                fontWeight: 300,
                color: colors.goldShimmer,
              }}
            >
              приглашение
            </Box>{' '}
            в коллекцию вечеров. Заходите —{' '}
            <Box
              component="span"
              sx={{
                fontFamily: fonts.display,
                fontStyle: 'italic',
                fontWeight: 300,
                color: colors.goldShimmer,
              }}
            >
              мы рядом
            </Box>
            .
          </Typography>
          <Eyebrow variant="light">Добро пожаловать</Eyebrow>
        </Box>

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
          © MMXXVI · Кононетова Мария
        </Box>
      </Box>

      {/* === Правая колонка === */}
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
          <Eyebrow sx={{ marginBottom: '20px' }}>Создание аккаунта</Eyebrow>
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
            Заведите{' '}
            <Box
              component="span"
              sx={{
                fontFamily: fonts.display,
                fontStyle: 'italic',
                fontWeight: 300,
                color: colors.goldDark,
              }}
            >
              аккаунт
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
            История заказов, сохранённые адреса и быстрое оформление в одно касание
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
              label="Имя и фамилия"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              fullWidth
              autoFocus
              sx={{ marginBottom: '20px' }}
            />
            <TextField
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              fullWidth
              sx={{ marginBottom: '20px' }}
            />
            <TextField
              label="Пароль"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              fullWidth
              helperText="Минимум 8 символов"
              inputProps={{ minLength: 8 }}
              sx={{ marginBottom: '24px' }}
            />

            {auth.error && (
              <Alert severity="error" sx={{ marginBottom: '20px', fontFamily: fonts.sans }}>
                {auth.error}
              </Alert>
            )}

            <ShimmerGoldButton
              type="submit"
              disabled={submitting}
              sx={{ width: '100%', marginBottom: '24px' }}
            >
              {submitting ? 'Создаётся…' : 'Зарегистрироваться'}
            </ShimmerGoldButton>

            <Box
              sx={{
                textAlign: 'center',
                fontFamily: fonts.sans,
                fontSize: '0.9rem',
                color: colors.textMuted,
              }}
            >
              Уже есть аккаунт?{' '}
              <Box
                component={RouterLink}
                to="/login"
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
                Войти
              </Box>
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
