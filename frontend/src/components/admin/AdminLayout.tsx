/**
 * Layout административных страниц.
 * Бирюзовый AppBar с золотой нижней границей + боковое меню слева
 * с золотым разделителем + контент справа.
 *
 * Премиальная стилистика согласована с покупательской частью.
 */
import { useState } from 'react';
import { Link as RouterLink, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  AppBar,
  Box,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Toolbar,
  Typography,
  Divider,
} from '@mui/material';
import {
  Dashboard,
  Category as CategoryIcon,
  LocalShipping,
  Inventory,
  Movie,
  CardGiftcard,
  Receipt,
  AccountCircle,
  Storefront,
  Build,
  BarChart,
} from '@mui/icons-material';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { logout } from '../../features/auth/authSlice';
import { colors } from '../../theme/theme';

const DRAWER_WIDTH = 260;

interface MenuItem {
  to: string;
  label: string;
  icon: React.ReactElement;
  /** Для каких ролей пункт виден. */
  roles?: ('admin' | 'owner' | 'warehouse')[];
}

const ADMIN_MENU: MenuItem[] = [
  { to: '/admin', label: 'Сводка', icon: <Dashboard />, roles: ['admin', 'owner'] },
  { to: '/admin/orders', label: 'Заказы', icon: <Receipt />, roles: ['admin', 'owner'] },
  { to: '/admin/sets', label: 'Наборы', icon: <CardGiftcard />, roles: ['admin', 'owner'] },
  { to: '/admin/categories', label: 'Категории', icon: <CategoryIcon />, roles: ['admin', 'owner'] },
  { to: '/admin/components', label: 'Компоненты', icon: <Inventory />, roles: ['admin', 'owner'] },
  { to: '/admin/scenarios', label: 'Сценарии', icon: <Movie />, roles: ['admin', 'owner'] },
  { to: '/admin/suppliers', label: 'Поставщики', icon: <LocalShipping />, roles: ['admin', 'owner'] },
  { to: '/admin/reports', label: 'Отчёты', icon: <BarChart />, roles: ['admin', 'owner'] },
];

const WAREHOUSE_MENU: MenuItem[] = [
  { to: '/warehouse/assembly', label: 'Сборка заказов', icon: <Build /> },
];

interface Props {
  variant: 'admin' | 'warehouse';
}

export default function AdminLayout({ variant }: Props) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector((s) => s.auth.user);

  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);

  const items = variant === 'admin' ? ADMIN_MENU : WAREHOUSE_MENU;

  const handleLogout = () => {
    setMenuAnchor(null);
    dispatch(logout());
    navigate('/');
  };

  const sidebarContent = (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Box
        sx={{
          py: 3,
          px: 3,
          borderBottom: `2px solid ${colors.gold}`,
          textAlign: 'center',
        }}
      >
        <Typography
          variant="h5"
          sx={{
            fontFamily: '"Playfair Display", serif',
            color: colors.azureDark,
            fontWeight: 500,
          }}
        >
          Gift Shop
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
          {variant === 'admin' ? 'Панель администратора' : 'Сборка заказов'}
        </Typography>
      </Box>

      <List sx={{ flexGrow: 1, py: 1 }}>
        {items.map((item) => (
          <ListItemButton
            key={item.to}
            component={NavLink}
            to={item.to}
            end={item.to === '/admin'}
            sx={{
              mx: 1,
              my: 0.5,
              borderRadius: 1,
              '&.active': {
                bgcolor: colors.azureLight,
                color: colors.azureDark,
                fontWeight: 500,
                '& .MuiListItemIcon-root': {
                  color: colors.azureDark,
                },
                '& .MuiListItemText-primary': {
                  fontWeight: 500,
                },
              },
              '&:hover': {
                bgcolor: colors.cream,
              },
            }}
          >
            <ListItemIcon sx={{ minWidth: 36, color: colors.textMuted }}>
              {item.icon}
            </ListItemIcon>
            <ListItemText primary={item.label} />
          </ListItemButton>
        ))}
      </List>

      <Divider />
      <Box sx={{ p: 2 }}>
        <ListItemButton
          component={RouterLink}
          to="/"
          sx={{ borderRadius: 1 }}
        >
          <ListItemIcon sx={{ minWidth: 36, color: colors.textMuted }}>
            <Storefront />
          </ListItemIcon>
          <ListItemText primary="Перейти в магазин" />
        </ListItemButton>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      {/* Sidebar */}
      <Drawer
        variant="permanent"
        sx={{
          width: DRAWER_WIDTH,
          flexShrink: 0,
          '& .MuiDrawer-paper': {
            width: DRAWER_WIDTH,
            boxSizing: 'border-box',
            bgcolor: colors.paper,
            borderRight: `1px solid ${colors.cream}`,
          },
        }}
      >
        {sidebarContent}
      </Drawer>

      {/* Main */}
      <Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
        <AppBar
          position="static"
          elevation={0}
          sx={{
            bgcolor: colors.paper,
            color: colors.textDark,
            borderBottom: `2px solid ${colors.gold}`,
          }}
        >
          <Toolbar>
            <Typography
              variant="h6"
              sx={{
                flexGrow: 1,
                fontFamily: '"Playfair Display", serif',
                color: colors.azureDark,
              }}
            >
              {variant === 'admin' ? 'Администрирование' : 'Сборка заказов'}
            </Typography>
            {user && (
              <>
                <Typography variant="body2" color="text.secondary" sx={{ mr: 1 }}>
                  {user.full_name}
                </Typography>
                <IconButton onClick={(e) => setMenuAnchor(e.currentTarget)}>
                  <AccountCircle sx={{ color: colors.azureDark }} />
                </IconButton>
                <Menu
                  anchorEl={menuAnchor}
                  open={Boolean(menuAnchor)}
                  onClose={() => setMenuAnchor(null)}
                >
                  <MenuItem disabled sx={{ opacity: '1 !important' }}>
                    <Typography variant="body2" color="text.secondary">
                      Роль: {user.role}
                    </Typography>
                  </MenuItem>
                  <MenuItem onClick={handleLogout}>Выйти</MenuItem>
                </Menu>
              </>
            )}
          </Toolbar>
        </AppBar>

        <Box component="main" sx={{ flexGrow: 1, p: 3 }}>
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}
