/**
 * Детальная страница заказа в админке.
 * Показывает: данные клиента, состав, доставка, история статусов,
 * выпадающий список «Сменить статус» с опциональной заметкой.
 *
 * Допустимые переходы определяет бэкенд — мы просто показываем
 * все варианты и обрабатываем 409 «недопустимый переход».
 */
import { useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  Grid,
  IconButton,
  InputLabel,
  List,
  ListItem,
  MenuItem,
  Select,
  Snackbar,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { ArrowBack, History as HistoryIcon } from '@mui/icons-material';
import { adminOrdersApi } from '../../api/adminApi';
import type { OrderAdminDetail, OrderHistoryEntry } from '../../api/adminTypes';
import type { OrderStatus } from '../../api/types';
import {
  formatDateTime,
  formatDeliveryMethod,
  formatOrderStatus,
  formatPrice,
} from '../../utils/format';
import { colors } from '../../theme/theme';

const ALL_STATUSES: OrderStatus[] = [
  'new',
  'assembly',
  'awaiting_components',
  'packed',
  'shipped',
  'delivered',
  'cancelled',
];

export default function AdminOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [order, setOrder] = useState<OrderAdminDetail | null>(null);
  const [history, setHistory] = useState<OrderHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const [changingStatus, setChangingStatus] = useState(false);
  const [newStatus, setNewStatus] = useState<OrderStatus | ''>('');
  const [statusNote, setStatusNote] = useState('');
  const [snackbar, setSnackbar] = useState<{ message: string; severity: 'success' | 'error' } | null>(null);

  const refresh = () => {
    if (!id) return;
    const orderId = parseInt(id, 10);
    if (isNaN(orderId)) return;
    setLoading(true);
    Promise.all([adminOrdersApi.detail(orderId), adminOrdersApi.history(orderId)])
      .then(([o, h]) => {
        setOrder(o);
        setHistory(h);
      })
      .catch(() => setOrder(null))
      .finally(() => setLoading(false));
  };

  useEffect(refresh, [id]);

  const handleChangeStatus = async () => {
    if (!order || !newStatus) return;
    try {
      await adminOrdersApi.changeStatus(order.id, newStatus, statusNote || undefined);
      setSnackbar({ message: 'Статус изменён', severity: 'success' });
      setChangingStatus(false);
      setNewStatus('');
      setStatusNote('');
      refresh();
    } catch (err: any) {
      setSnackbar({
        message: err?.response?.data?.detail || 'Не удалось изменить статус',
        severity: 'error',
      });
    }
  };

  if (loading) return <Typography>Загрузка...</Typography>;
  if (!order) {
    return (
      <Box>
        <Typography variant="h4">Заказ не найден</Typography>
        <Button component={RouterLink} to="/admin/orders" sx={{ mt: 2 }}>
          К списку заказов
        </Button>
      </Box>
    );
  }

  const isFinal = order.status === 'delivered' || order.status === 'cancelled';

  return (
    <Box>
      <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 1 }}>
        <IconButton onClick={() => navigate('/admin/orders')}>
          <ArrowBack />
        </IconButton>
        <Box sx={{ flexGrow: 1 }}>
          <Typography variant="h3">Заказ {order.order_number}</Typography>
          <Typography color="text.secondary">
            Создан {formatDateTime(order.created_at)}
          </Typography>
        </Box>
        <Chip
          label={formatOrderStatus(order.status)}
          color="primary"
          sx={{ fontSize: '1rem', py: 2.5, px: 1 }}
        />
      </Stack>

      <Box sx={{ mb: 3 }}>
        <Button
          variant="contained"
          onClick={() => setChangingStatus(true)}
          disabled={isFinal}
        >
          {isFinal ? 'Заказ в финальном статусе' : 'Сменить статус'}
        </Button>
      </Box>

      <Grid container spacing={3}>
        {/* Состав заказа */}
        <Grid item xs={12} md={7}>
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h5" sx={{ mb: 2 }}>Состав заказа</Typography>
              <List disablePadding>
                {order.items.map((item, idx) => (
                  <Box key={idx}>
                    {idx > 0 && <Divider />}
                    <ListItem disableGutters sx={{ py: 1.5 }}>
                      <Stack direction="row" sx={{ width: '100%' }}>
                        <Box sx={{ flexGrow: 1 }}>
                          <Typography sx={{ fontWeight: 500 }}>{item.gift_set_name}</Typography>
                          <Typography variant="body2" color="text.secondary">
                            {item.quantity} × {formatPrice(item.unit_price_snapshot)}
                          </Typography>
                        </Box>
                        <Typography sx={{ minWidth: 100, textAlign: 'right' }}>
                          {formatPrice(item.line_total)}
                        </Typography>
                      </Stack>
                    </ListItem>
                  </Box>
                ))}
              </List>
              <Divider sx={{ my: 2 }} />
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="h6">Итого</Typography>
                <Typography variant="h5" sx={{ color: colors.goldDark, fontFamily: 'Roboto' }}>
                  {formatPrice(order.total_amount)}
                </Typography>
              </Stack>
            </CardContent>
          </Card>

          {/* История статусов */}
          <Card>
            <CardContent>
              <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
                <HistoryIcon sx={{ color: colors.azureDark }} />
                <Typography variant="h5">История статусов</Typography>
              </Stack>
              <List disablePadding>
                {history.map((h, idx) => (
                  <Box key={idx}>
                    {idx > 0 && <Divider />}
                    <ListItem disableGutters sx={{ py: 1.5 }}>
                      <Stack direction="row" alignItems="center" spacing={2} sx={{ width: '100%' }}>
                        <Chip label={formatOrderStatus(h.status)} size="small" color="primary" />
                        <Box sx={{ flexGrow: 1 }}>
                          {h.note && <Typography>{h.note}</Typography>}
                          <Typography variant="caption" color="text.secondary">
                            {h.changed_by_name || 'Система'} · {formatDateTime(h.created_at)}
                          </Typography>
                        </Box>
                      </Stack>
                    </ListItem>
                  </Box>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>

        {/* Клиент + доставка */}
        <Grid item xs={12} md={5}>
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h5" sx={{ mb: 2 }}>Клиент</Typography>
              <Stack spacing={1.5}>
                <Box>
                  <Typography variant="caption" color="text.secondary">ФИО</Typography>
                  <Typography>{order.customer.full_name}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Email</Typography>
                  <Typography>{order.customer.email}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Телефон</Typography>
                  <Typography>{order.customer.phone}</Typography>
                </Box>
              </Stack>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <Typography variant="h5" sx={{ mb: 2 }}>Доставка</Typography>
              <Stack spacing={1.5}>
                <Box>
                  <Typography variant="caption" color="text.secondary">Способ</Typography>
                  <Typography>{formatDeliveryMethod(order.delivery_method)}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Адрес</Typography>
                  <Typography>{order.delivery_address}</Typography>
                </Box>
                {order.notes && (
                  <Box>
                    <Typography variant="caption" color="text.secondary">Заметка</Typography>
                    <Typography>{order.notes}</Typography>
                  </Box>
                )}
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Диалог смены статуса */}
      <Dialog open={changingStatus} onClose={() => setChangingStatus(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Сменить статус заказа</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <Alert severity="info">
              Текущий статус: <strong>{formatOrderStatus(order.status)}</strong>.
              Бэкенд проверит, разрешён ли выбранный переход.
            </Alert>
            <FormControl fullWidth required>
              <InputLabel>Новый статус</InputLabel>
              <Select
                value={newStatus}
                label="Новый статус"
                onChange={(e) => setNewStatus(e.target.value as OrderStatus)}
              >
                {ALL_STATUSES
                  .filter((s) => s !== order.status)
                  .map((s) => (
                    <MenuItem key={s} value={s}>{formatOrderStatus(s)}</MenuItem>
                  ))}
              </Select>
            </FormControl>
            <TextField
              label="Заметка (опционально)"
              value={statusNote}
              onChange={(e) => setStatusNote(e.target.value)}
              multiline
              rows={2}
              fullWidth
              placeholder="Например: «Передан курьеру СДЭК, трек-номер 12345»"
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setChangingStatus(false)}>Отмена</Button>
          <Button
            variant="contained"
            onClick={handleChangeStatus}
            disabled={!newStatus}
          >
            Сменить статус
          </Button>
        </DialogActions>
      </Dialog>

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
