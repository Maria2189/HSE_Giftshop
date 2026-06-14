import { Link as RouterLink, useNavigate, Outlet } from 'react-router-dom';
import {
  AppBar,
  Box,
  Container,
  IconButton,
  Toolbar,
  Badge,
  Menu,
  MenuItem,
  useScrollTrigger,
} from '@mui/material';
import { ShoppingCartOutlined, PersonOutline, SearchOutlined } from '@mui/icons-material';
import { useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { logout } from '../../features/auth/authSlice';
import { colors, fonts } from '../../theme/theme';

/**
 * Премиум-Layout: тонкая sticky-шапка с blur,
 * мульти-колоночный подвал на тёмном фоне.
 *
 * Шапка:
 *   - Логотип «G» в круге + название Gift Shop / Maison · Est. 2026
 *   - Пункты меню (Каталог, Доставка...) с золотым подчёркиванием при hover
 *   - Иконки: поиск, корзина с бейджем, профиль
 *   - При скролле уменьшается padding (animation через useScrollTrigger)
 *
 * Подвал:
 *   - Тёмный teal-night фон
 *   - 4 колонки: бренд / каталог / помощь / контакты
 *   - Большая курсивная подпись «Gift Shop» в стиле fashion-house
 */
export default function Layout() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const auth = useAppSelector((s) => s.auth);
  const cart = useAppSelector((s) => s.cart.cart);
  const cartCount = cart?.items.reduce((sum, it) => sum + it.quantity, 0) || 0;

  const scrolled = useScrollTrigger({ threshold: 30, disableHysteresis: true });

  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);

  const handleLogout = () => {
    setMenuAnchor(null);
    dispatch(logout());
    navigate('/');
  };

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100vh',
        bgcolor: 'background.default',
      }}
    >
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          padding: scrolled ? '8px 0' : '14px 0',
          transition: 'padding 0.4s ease, background-color 0.4s ease',
          backgroundColor: scrolled ? 'rgba(250, 247, 240, 0.95)' : 'rgba(250, 247, 240, 0.85)',
        }}
      >
        <Container maxWidth="xl">
          <Toolbar disableGutters sx={{ minHeight: { xs: 56, md: 64 } }}>
            {/* === ЛОГОТИП === */}
            <Box
              component={RouterLink}
              to="/"
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1.75,
                textDecoration: 'none',
                color: 'inherit',
                flexGrow: 1,
              }}
            >
              <Box
                sx={{
                  width: 38,
                  height: 38,
                  borderRadius: '50%',
                  border: `1.5px solid ${colors.gold}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: fonts.serif,
                  fontStyle: 'italic',
                  fontSize: '1.3rem',
                  color: colors.azureDark,
                  position: 'relative',
                  '&::before': {
                    content: '""',
                    position: 'absolute',
                    inset: '-4px',
                    borderRadius: '50%',
                    border: `0.5px solid ${colors.gold}`,
                    opacity: 0.4,
                  },
                }}
              >
                G
              </Box>
              <Box sx={{ display: 'flex', flexDirection: 'column', lineHeight: 1 }}>
                <Box
                  sx={{
                    fontFamily: fonts.serif,
                    fontSize: '1.15rem',
                    fontWeight: 500,
                    letterSpacing: '0.02em',
                    color: colors.azureDeep,
                  }}
                >
                  Gift Shop
                </Box>
                <Box
                  sx={{
                    fontFamily: fonts.mono,
                    fontSize: '0.62rem',
                    letterSpacing: '0.25em',
                    color: colors.goldDark,
                    marginTop: '4px',
                    textTransform: 'uppercase',
                  }}
                >
                  Создан · ДДММГГГГ
                </Box>
              </Box>
            </Box>

            {/* === НАВИГАЦИЯ === */}
            <Box
              sx={{
                display: { xs: 'none', md: 'flex' },
                gap: '36px',
                marginRight: '32px',
              }}
            >
              {[
                { to: '/catalog', label: 'Каталог' },
                { to: '/orders', label: 'Заказы', auth: true },
              ].map((link) => {
                if (link.auth && auth.status !== 'authenticated') return null;
                return (
                  <Box
                    key={link.to}
                    component={RouterLink}
                    to={link.to}
                    sx={{
                      textDecoration: 'none',
                      color: colors.ink,
                      fontFamily: fonts.sans,
                      fontSize: '0.85rem',
                      fontWeight: 400,
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                      position: 'relative',
                      paddingY: '4px',
                      transition: 'color 0.3s',
                      '&::after': {
                        content: '""',
                        position: 'absolute',
                        bottom: 0,
                        left: 0,
                        width: 0,
                        height: '1px',
                        backgroundColor: colors.gold,
                        transition: 'width 0.3s ease',
                      },
                      '&:hover': { color: colors.azureDark },
                      '&:hover::after': { width: '100%' },
                    }}
                  >
                    {link.label}
                  </Box>
                );
              })}
            </Box>

            {/* === ИКОНКИ === */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <IconButton
                aria-label="Корзина"
                component={RouterLink}
                to="/cart"
                sx={{
                  width: 40,
                  height: 40,
                  border: '1px solid rgba(45, 122, 127, 0.25)',
                  borderRadius: '50%',
                  color: colors.azureDark,
                  transition: 'all 0.3s',
                  '&:hover': {
                    borderColor: colors.gold,
                    color: colors.azureDeep,
                    transform: 'translateY(-1px)',
                  },
                }}
              >
                <Badge
                  badgeContent={cartCount}
                  sx={{
                    '& .MuiBadge-badge': {
                      backgroundColor: colors.gold,
                      color: colors.azureNight,
                      fontFamily: fonts.mono,
                      fontWeight: 600,
                      fontSize: '0.6rem',
                      minWidth: '18px',
                      height: '18px',
                    },
                  }}
                >
                  <ShoppingCartOutlined sx={{ fontSize: '1.05rem' }} />
                </Badge>
              </IconButton>

              {auth.status === 'authenticated' && auth.user ? (
                <>
                  <IconButton
                    onClick={(e) => setMenuAnchor(e.currentTarget)}
                    aria-label="Меню пользователя"
                    sx={{
                      width: 40,
                      height: 40,
                      border: '1px solid rgba(45, 122, 127, 0.25)',
                      borderRadius: '50%',
                      color: colors.azureDark,
                      '&:hover': {
                        borderColor: colors.gold,
                        color: colors.azureDeep,
                      },
                    }}
                  >
                    <PersonOutline sx={{ fontSize: '1.05rem' }} />
                  </IconButton>
                  <Menu
                    anchorEl={menuAnchor}
                    open={Boolean(menuAnchor)}
                    onClose={() => setMenuAnchor(null)}
                    PaperProps={{
                      sx: {
                        mt: 1.5,
                        border: `1px solid ${colors.cream}`,
                        borderTop: `2px solid ${colors.gold}`,
                        minWidth: 220,
                      },
                    }}
                  >
                    <MenuItem
                      disabled
                      sx={{
                        opacity: '1 !important',
                        fontFamily: fonts.mono,
                        fontSize: '0.7rem',
                        letterSpacing: '0.15em',
                        color: colors.textMuted,
                        textTransform: 'uppercase',
                      }}
                    >
                      {auth.user.email}
                    </MenuItem>
                    <MenuItem
                      component={RouterLink}
                      to="/orders"
                      onClick={() => setMenuAnchor(null)}
                      sx={{ fontFamily: fonts.sans, fontSize: '0.9rem' }}
                    >
                      Мои заказы
                    </MenuItem>
                    {(auth.user.role === 'admin' || auth.user.role === 'owner') && (
                      <MenuItem
                        component={RouterLink}
                        to="/admin"
                        onClick={() => setMenuAnchor(null)}
                        sx={{
                          fontFamily: fonts.sans,
                          fontSize: '0.9rem',
                          color: colors.azureDark,
                          fontWeight: 500,
                        }}
                      >
                        Админ-панель
                      </MenuItem>
                    )}
                    {auth.user.role === 'warehouse' && (
                      <MenuItem
                        component={RouterLink}
                        to="/warehouse/assembly"
                        onClick={() => setMenuAnchor(null)}
                        sx={{
                          fontFamily: fonts.sans,
                          fontSize: '0.9rem',
                          color: colors.azureDark,
                          fontWeight: 500,
                        }}
                      >
                        Сборка заказов
                      </MenuItem>
                    )}
                    <MenuItem
                      onClick={handleLogout}
                      sx={{ fontFamily: fonts.sans, fontSize: '0.9rem' }}
                    >
                      Выйти
                    </MenuItem>
                  </Menu>
                </>
              ) : (
                <Box
                  component={RouterLink}
                  to="/login"
                  sx={{
                    marginLeft: '8px',
                    paddingY: '8px',
                    paddingX: '20px',
                    border: `1px solid ${colors.gold}`,
                    color: colors.azureDark,
                    fontFamily: fonts.sans,
                    fontSize: '0.75rem',
                    fontWeight: 500,
                    letterSpacing: '0.18em',
                    textTransform: 'uppercase',
                    textDecoration: 'none',
                    transition: 'all 0.3s',
                    '&:hover': {
                      backgroundColor: colors.gold,
                      color: colors.azureNight,
                    },
                  }}
                >
                  Войти
                </Box>
              )}
            </Box>
          </Toolbar>
        </Container>
      </AppBar>

      {/* Spacer под фиксированной шапкой.
          Высота: padding 14*2 + Toolbar minHeight 64 = 92px на десктопе,
                  padding 14*2 + Toolbar minHeight 56 = 84px на мобильных.
          Берём с небольшим запасом, чтобы контент гарантированно не уезжал под шапку. */}
      <Box sx={{ height: { xs: 88, md: 96 } }} />

      {/* Основной контент */}
      <Box component="main" sx={{ flexGrow: 1 }}>
        <Outlet />
      </Box>

      {/* === ПОДВАЛ === */}
      <Box
        component="footer"
        sx={{
          mt: 'auto',
          backgroundColor: colors.azureNight,
          color: colors.ivory,
          padding: { xs: '60px 24px 24px', md: '80px 48px 32px' },
        }}
      >
        <Container maxWidth="xl" disableGutters>
          {/* Верхняя часть — 4 колонки */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: '2fr 1fr 1fr 1fr' },
              gap: { xs: '40px', md: '48px' },
              paddingBottom: '60px',
              borderBottom: `1px solid rgba(212, 175, 55, 0.2)`,
            }}
          >
            {/* Бренд */}
            <Box>
              <Box
                sx={{
                  fontFamily: fonts.serif,
                  fontStyle: 'italic',
                  fontWeight: 400,
                  fontSize: '3rem',
                  lineHeight: 1,
                  color: colors.goldShimmer,
                  marginBottom: '16px',
                }}
              >
                Gift Shop
              </Box>
              <Box
                sx={{
                  fontFamily: fonts.display,
                  fontStyle: 'italic',
                  fontSize: '1rem',
                  color: 'rgba(250, 247, 240, 0.7)',
                  maxWidth: '320px',
                  lineHeight: 1.6,
                }}
              >
                Подарочные наборы со сценариями совместного времяпрепровождения. Москва,
                Россия, 2026.
              </Box>
            </Box>

            {/* Каталог */}
            <FooterColumn
              title="Каталог"
              links={[
                { label: 'Киновечер', to: '/catalog?category=cinema' },
                { label: 'Романтический ужин', to: '/catalog?category=romantic' },
                { label: 'Семейные игры', to: '/catalog?category=family' },
                { label: 'Все наборы', to: '/catalog' },
              ]}
            />

            {/* Помощь */}
            <FooterColumn
              title="Помощь"
              links={[
                { label: 'Доставка', to: '#' },
                { label: 'Оплата', to: '#' },
                { label: 'Возврат', to: '#' },
                { label: 'FAQ', to: '#' },
              ]}
            />

            {/* Контакты */}
            <FooterColumn
              title="Контакты"
              links={[
                { label: '+7 (XXX) XXX-XX-XX', to: '#' },
                { label: 'hello@giftshop.ru', to: '#' },
                { label: 'Telegram', to: '#' },
                { label: 'Instagram', to: '#' },
              ]}
            />
          </Box>

          {/* Низ */}
          <Box
            sx={{
              paddingTop: '32px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 2,
              fontFamily: fonts.mono,
              fontSize: '0.7rem',
              letterSpacing: '0.15em',
              color: 'rgba(250, 247, 240, 0.5)',
              textTransform: 'uppercase',
            }}
          >
            <span>© ДДММГГГГ · Gift Shop · Все права защищены</span>
            <span>Политика конфиденциальности · Кононетова Мария</span>
          </Box>
        </Container>
      </Box>
    </Box>
  );
}

// === Подкомпонент колонки футера ===
function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: { label: string; to: string }[];
}) {
  return (
    <Box>
      <Box
        component="h4"
        sx={{
          fontFamily: fonts.mono,
          fontSize: '0.7rem',
          letterSpacing: '0.25em',
          color: colors.gold,
          textTransform: 'uppercase',
          marginBottom: '20px',
          fontWeight: 400,
        }}
      >
        {title}
      </Box>
      <Box component="ul" sx={{ listStyle: 'none', padding: 0, margin: 0 }}>
        {links.map((link) => (
          <Box component="li" key={link.label} sx={{ marginBottom: '12px' }}>
            <Box
              component={RouterLink}
              to={link.to}
              sx={{
                color: 'rgba(250, 247, 240, 0.75)',
                textDecoration: 'none',
                fontSize: '0.9rem',
                fontFamily: fonts.sans,
                transition: 'color 0.3s',
                '&:hover': { color: colors.goldShimmer },
              }}
            >
              {link.label}
            </Box>
          </Box>
        ))}
      </Box>
    </Box>
  );
}
