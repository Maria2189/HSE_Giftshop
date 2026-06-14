/**
 * Дашборд админки. Показывает три карточки-виджета:
 * - Заказов в статусе «Новый»
 * - Заказов в сборке (assembly + awaiting_components)
 * - Компонентов с низким остатком (< 5)
 */
import { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Box,
  Card,
  CardContent,
  Grid,
  Stack,
  Typography,
  Button,
} from '@mui/material';
import {
  Receipt,
  Build as BuildIcon,
  Warning,
} from '@mui/icons-material';
import { adminOrdersApi, adminComponentsApi } from '../../api/adminApi';
import { useAppSelector } from '../../app/hooks';
import { colors } from '../../theme/theme';

interface StatCard {
  label: string;
  value: number | string;
  link: string;
  icon: React.ReactElement;
  iconColor: string;
}

export default function AdminDashboardPage() {
  const user = useAppSelector((s) => s.auth.user);
  const [newOrders, setNewOrders] = useState(0);
  const [assemblyOrders, setAssemblyOrders] = useState(0);
  const [lowStockCount, setLowStockCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      adminOrdersApi.list({ status: 'new' }),
      adminOrdersApi.list({ status: 'assembly' }),
      adminComponentsApi.list(),
    ])
      .then(([newO, asmO, comps]) => {
        if (cancelled) return;
        setNewOrders(newO.length);
        setAssemblyOrders(asmO.length);
        setLowStockCount(comps.filter((c) => c.current_stock < 5).length);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const stats: StatCard[] = [
    {
      label: 'Новые заказы',
      value: loading ? '...' : newOrders,
      link: '/admin/orders?status=new',
      icon: <Receipt fontSize="large" />,
      iconColor: colors.azure,
    },
    {
      label: 'В сборке',
      value: loading ? '...' : assemblyOrders,
      link: '/admin/orders?status=assembly',
      icon: <BuildIcon fontSize="large" />,
      iconColor: colors.gold,
    },
    {
      label: 'Низкий остаток',
      value: loading ? '...' : lowStockCount,
      link: '/admin/components',
      icon: <Warning fontSize="large" />,
      iconColor: '#D32F2F',
    },
  ];

  return (
    <Box>
      <Typography variant="h3" sx={{ mb: 1 }}>
        Здравствуйте, {user?.full_name}
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 4 }}>
        Сводка по магазину на текущий момент
      </Typography>

      <Grid container spacing={3} sx={{ mb: 4 }}>
        {stats.map((stat) => (
          <Grid item xs={12} sm={6} md={4} key={stat.label}>
            <Card
              component={RouterLink}
              to={stat.link}
              sx={{
                textDecoration: 'none',
                display: 'block',
                height: '100%',
                cursor: 'pointer',
              }}
            >
              <CardContent>
                <Stack direction="row" spacing={2} alignItems="center">
                  <Box sx={{ color: stat.iconColor }}>{stat.icon}</Box>
                  <Box sx={{ flexGrow: 1 }}>
                    <Typography variant="body2" color="text.secondary">
                      {stat.label}
                    </Typography>
                    <Typography
                      variant="h3"
                      sx={{ fontFamily: 'Roboto', fontWeight: 500, color: colors.textDark }}
                    >
                      {stat.value}
                    </Typography>
                  </Box>
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Card>
        <CardContent>
          <Typography variant="h5" sx={{ mb: 2 }}>
            Быстрые действия
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <Button component={RouterLink} to="/admin/orders" variant="contained">
              Все заказы
            </Button>
            <Button component={RouterLink} to="/admin/sets" variant="outlined">
              Управление наборами
            </Button>
            <Button component={RouterLink} to="/admin/components" variant="outlined">
              Склад компонентов
            </Button>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}
