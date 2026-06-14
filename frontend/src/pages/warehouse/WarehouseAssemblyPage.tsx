/**
 * Список заказов в сборку для роли warehouse.
 * Показываются заказы со статусом ASSEMBLY и AWAITING_COMPONENTS.
 */
import { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Box,
  Card,
  CardContent,
  Chip,
  List,
  ListItem,
  Stack,
  Typography,
} from '@mui/material';
import { Build } from '@mui/icons-material';
import { warehouseApi } from '../../api/adminApi';
import type { AssemblyOrder } from '../../api/adminTypes';
import { formatOrderStatus } from '../../utils/format';
import { colors } from '../../theme/theme';

export default function WarehouseAssemblyPage() {
  const [orders, setOrders] = useState<AssemblyOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    warehouseApi.assemblyQueue().then(setOrders).finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <Typography>Загрузка...</Typography>;
  }

  return (
    <Box>
      <Typography variant="h3" sx={{ mb: 1 }}>Очередь сборки</Typography>
      <Typography color="text.secondary" sx={{ mb: 4 }}>
        Заказы, готовые к сборке. Кликните на заказ, чтобы перейти к упаковке.
      </Typography>

      {orders.length === 0 ? (
        <Card>
          <CardContent sx={{ textAlign: 'center', py: 6 }}>
            <Build sx={{ fontSize: 48, color: colors.azureDark, mb: 2 }} />
            <Typography variant="h5" sx={{ mb: 1 }}>Очередь пуста</Typography>
            <Typography color="text.secondary">
              Сейчас нет заказов на сборке. Когда администратор переведёт заказ в статус «В сборке»,
              он появится здесь.
            </Typography>
          </CardContent>
        </Card>
      ) : (
        <Stack spacing={2}>
          {orders.map((o) => (
            <Card
              key={o.id}
              component={RouterLink}
              to={`/warehouse/assembly/${o.id}`}
              sx={{ textDecoration: 'none', display: 'block' }}
            >
              <CardContent>
                <Stack direction="row" alignItems="center" spacing={2}>
                  <Box sx={{ flexGrow: 1 }}>
                    <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 1 }}>
                      <Typography variant="h5" sx={{ fontFamily: 'Roboto', fontWeight: 500 }}>
                        {o.order_number}
                      </Typography>
                      <Chip label={formatOrderStatus(o.status)} size="small" color="secondary" />
                    </Stack>
                    <List dense disablePadding>
                      {o.items.map((it) => (
                        <ListItem key={it.gift_set_id} disableGutters sx={{ py: 0.25 }}>
                          <Typography variant="body2">
                            <strong>{it.quantity}</strong> × {it.gift_set_name}
                          </Typography>
                        </ListItem>
                      ))}
                    </List>
                    <Typography variant="caption" color="text.secondary">
                      Доставка: {o.delivery_address}
                    </Typography>
                  </Box>
                </Stack>
              </CardContent>
            </Card>
          ))}
        </Stack>
      )}
    </Box>
  );
}
