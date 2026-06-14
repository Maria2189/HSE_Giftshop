/**
 * Страница упаковки одного заказа сборщиком.
 * Показывает что нужно собрать, поле для заметки (например, номер коробки),
 * и большую кнопку «Упаковано».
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
  Divider,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Snackbar,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { ArrowBack, CheckCircle } from '@mui/icons-material';
import { warehouseApi } from '../../api/adminApi';
import type { AssemblyOrder } from '../../api/adminTypes';
import { formatOrderStatus } from '../../utils/format';
import { colors } from '../../theme/theme';

export default function WarehousePackPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [order, setOrder] = useState<AssemblyOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [packNote, setPackNote] = useState('');
  const [packing, setPacking] = useState(false);
  const [snackbar, setSnackbar] = useState<{ message: string; severity: 'success' | 'error' } | null>(null);

  useEffect(() => {
    if (!id) return;
    const orderId = parseInt(id, 10);
    if (isNaN(orderId)) return;
    warehouseApi
      .assemblyQueue()
      .then((orders) => setOrder(orders.find((o) => o.id === orderId) || null))
      .finally(() => setLoading(false));
  }, [id]);

  const handlePack = async () => {
    if (!order) return;
    setPacking(true);
    try {
      await warehouseApi.pack(order.id, packNote || undefined);
      setSnackbar({ message: 'Заказ помечен как упакованный', severity: 'success' });
      setTimeout(() => navigate('/warehouse/assembly'), 1000);
    } catch (err: any) {
      setSnackbar({
        message: err?.response?.data?.detail || 'Не удалось упаковать заказ',
        severity: 'error',
      });
      setPacking(false);
    }
  };

  if (loading) return <Typography>Загрузка...</Typography>;
  if (!order) {
    return (
      <Box>
        <Typography variant="h4">Заказ не найден или больше не в сборке</Typography>
        <Button component={RouterLink} to="/warehouse/assembly" sx={{ mt: 2 }}>
          К очереди сборки
        </Button>
      </Box>
    );
  }

  return (
    <Box>
      <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 3 }}>
        <IconButton onClick={() => navigate('/warehouse/assembly')}>
          <ArrowBack />
        </IconButton>
        <Box sx={{ flexGrow: 1 }}>
          <Typography variant="h3">{order.order_number}</Typography>
          <Chip label={formatOrderStatus(order.status)} size="small" color="secondary" sx={{ mt: 0.5 }} />
        </Box>
      </Stack>

      <Card sx={{ mb: 3, maxWidth: 700 }}>
        <CardContent>
          <Typography variant="h5" sx={{ mb: 2 }}>Что нужно собрать</Typography>
          <List>
            {order.items.map((it, idx) => (
              <Box key={it.gift_set_id}>
                {idx > 0 && <Divider />}
                <ListItem disableGutters sx={{ py: 1.5 }}>
                  <ListItemText
                    primary={
                      <Typography variant="h6" sx={{ fontFamily: 'Roboto', fontWeight: 400 }}>
                        {it.quantity} × {it.gift_set_name}
                      </Typography>
                    }
                  />
                </ListItem>
              </Box>
            ))}
          </List>
          <Divider sx={{ my: 2 }} />
          <Box>
            <Typography variant="caption" color="text.secondary">
              Адрес доставки
            </Typography>
            <Typography>{order.delivery_address}</Typography>
          </Box>
          {order.notes && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="caption" color="text.secondary">Комментарий клиента</Typography>
              <Typography>{order.notes}</Typography>
            </Box>
          )}
        </CardContent>
      </Card>

      <Card sx={{ maxWidth: 700, border: `2px solid ${colors.gold}` }}>
        <CardContent>
          <Typography variant="h5" sx={{ mb: 2 }}>Подтверждение упаковки</Typography>
          <Stack spacing={2}>
            <TextField
              label="Заметка (опционально)"
              value={packNote}
              onChange={(e) => setPackNote(e.target.value)}
              fullWidth
              placeholder="Например: «Упаковано в коробку 42, передано на отгрузку»"
            />
            <Button
              variant="contained"
              size="large"
              startIcon={<CheckCircle />}
              onClick={handlePack}
              disabled={packing}
              sx={{
                py: 2,
                fontSize: '1.1rem',
                bgcolor: colors.gold,
                color: colors.textDark,
                '&:hover': { bgcolor: colors.goldDark, color: '#fff' },
              }}
            >
              {packing ? 'Упаковка...' : 'Упаковано — отправить на доставку'}
            </Button>
            <Alert severity="info" variant="outlined">
              После нажатия заказ перейдёт в статус «Упакован». Дальше его примет администратор для отправки.
            </Alert>
          </Stack>
        </CardContent>
      </Card>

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
