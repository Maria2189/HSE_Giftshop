import { useEffect, useState } from 'react';
import { Link as RouterLink, useSearchParams } from 'react-router-dom';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Snackbar,
  Stack,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { Download } from '@mui/icons-material';
import { adminOrdersApi } from '../../api/adminApi';
import { csvApi } from '../../api/reportsApi';
import type { OrderAdminSummary } from '../../api/adminTypes';
import type { OrderStatus } from '../../api/types';
import { formatDateTime, formatOrderStatus, formatPrice } from '../../utils/format';
import { colors } from '../../theme/theme';

const STATUS_COLORS: Record<string, 'default' | 'primary' | 'secondary' | 'success' | 'error' | 'warning'> = {
  new: 'primary',
  assembly: 'secondary',
  awaiting_components: 'warning',
  packed: 'secondary',
  shipped: 'secondary',
  delivered: 'success',
  cancelled: 'error',
};

const STATUS_OPTIONS: OrderStatus[] = [
  'new',
  'assembly',
  'awaiting_components',
  'packed',
  'shipped',
  'delivered',
  'cancelled',
];

export default function AdminOrdersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const statusFilter = (searchParams.get('status') as OrderStatus | null) || '';
  const [emailFilter, setEmailFilter] = useState(searchParams.get('email') || '');

  const [orders, setOrders] = useState<OrderAdminSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [snackbar, setSnackbar] = useState<{ message: string; severity: 'success' | 'error' } | null>(null);

  const handleExportCsv = async () => {
    try {
      await csvApi.exportOrders();
      setSnackbar({ message: 'Файл orders.csv скачан', severity: 'success' });
    } catch {
      setSnackbar({ message: 'Не удалось скачать CSV', severity: 'error' });
    }
  };

  useEffect(() => {
    setLoading(true);
    adminOrdersApi
      .list({
        status: statusFilter || undefined,
        customer_email: emailFilter || undefined,
      })
      .then(setOrders)
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const applyEmailFilter = () => {
    const sp = new URLSearchParams(searchParams);
    if (emailFilter) sp.set('email', emailFilter);
    else sp.delete('email');
    setSearchParams(sp);
    setLoading(true);
    adminOrdersApi
      .list({
        status: statusFilter || undefined,
        customer_email: emailFilter || undefined,
      })
      .then(setOrders)
      .finally(() => setLoading(false));
  };

  const setStatusFilter = (status: OrderStatus | '') => {
    const sp = new URLSearchParams(searchParams);
    if (status) sp.set('status', status);
    else sp.delete('status');
    setSearchParams(sp);
  };

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 1 }}>
        <Box>
          <Typography variant="h3">Заказы</Typography>
          <Typography color="text.secondary" sx={{ mb: 3 }}>
            Все заказы магазина. Фильтрация по статусу и email клиента.
          </Typography>
        </Box>
        <Button
          variant="outlined"
          startIcon={<Download />}
          onClick={handleExportCsv}
        >
          Экспорт в CSV
        </Button>
      </Stack>

      {/* Фильтры */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <FormControl sx={{ minWidth: 200 }} size="small">
              <InputLabel>Статус</InputLabel>
              <Select
                value={statusFilter}
                label="Статус"
                onChange={(e) => setStatusFilter(e.target.value as OrderStatus | '')}
              >
                <MenuItem value="">Все</MenuItem>
                {STATUS_OPTIONS.map((s) => (
                  <MenuItem key={s} value={s}>{formatOrderStatus(s)}</MenuItem>
                ))}
              </Select>
            </FormControl>
            <TextField
              label="Email клиента"
              value={emailFilter}
              onChange={(e) => setEmailFilter(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && applyEmailFilter()}
              onBlur={applyEmailFilter}
              size="small"
              sx={{ flexGrow: 1 }}
            />
          </Stack>
        </CardContent>
      </Card>

      <TableContainer component={Paper} sx={{ border: `1px solid ${colors.cream}` }}>
        <Table>
          <TableHead>
            <TableRow sx={{ bgcolor: colors.azureLight }}>
              <TableCell>Номер</TableCell>
              <TableCell>Дата</TableCell>
              <TableCell>Клиент</TableCell>
              <TableCell align="center">Статус</TableCell>
              <TableCell align="center">Позиций</TableCell>
              <TableCell align="right">Сумма</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6}>Загрузка...</TableCell>
              </TableRow>
            ) : orders.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} sx={{ textAlign: 'center', py: 4 }}>
                  Заказов по этому фильтру нет
                </TableCell>
              </TableRow>
            ) : (
              orders.map((o) => (
                <TableRow
                  key={o.id}
                  hover
                  component={RouterLink}
                  to={`/admin/orders/${o.id}`}
                  sx={{
                    cursor: 'pointer',
                    textDecoration: 'none',
                    '& > *': { color: 'text.primary' },
                  }}
                >
                  <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.85em' }}>
                    {o.order_number}
                  </TableCell>
                  <TableCell sx={{ color: 'text.secondary', fontSize: '0.9em' }}>
                    {formatDateTime(o.created_at)}
                  </TableCell>
                  <TableCell>
                    <Box>{o.customer_name}</Box>
                    <Typography variant="caption" color="text.secondary">
                      {o.customer_email}
                    </Typography>
                  </TableCell>
                  <TableCell align="center">
                    <Chip
                      label={formatOrderStatus(o.status)}
                      size="small"
                      color={STATUS_COLORS[o.status] || 'default'}
                    />
                  </TableCell>
                  <TableCell align="center">{o.items_count}</TableCell>
                  <TableCell align="right" sx={{ color: colors.goldDark, fontWeight: 500 }}>
                    {formatPrice(o.total_amount)}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Snackbar open={Boolean(snackbar)} autoHideDuration={3000} onClose={() => setSnackbar(null)}>
        {snackbar ? (
          <Alert severity={snackbar.severity} onClose={() => setSnackbar(null)}>
            {snackbar.message}
          </Alert>
        ) : undefined}
      </Snackbar>
    </Box>
  );
}
