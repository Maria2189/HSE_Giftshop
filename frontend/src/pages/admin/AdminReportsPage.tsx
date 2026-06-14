/**
 * Страница отчётов для роли OWNER.
 *
 * Три вкладки:
 *   1. Выручка — сводные карточки с суммой, заказами, средним чеком
 *   2. Топ наборов — таблица + горизонтальная гистограмма
 *   3. Расход компонентов — таблица + гистограмма
 *
 * Над всеми вкладками — выбор периода (date_from, date_to).
 *
 * Внизу — кнопки экспорта CSV (компоненты и заказы).
 */
import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Grid,
  Paper,
  Snackbar,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import { Download } from '@mui/icons-material';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { reportsApi, csvApi } from '../../api/reportsApi';
import type {
  ComponentUsageEntry,
  RevenueSummary,
  TopSetEntry,
} from '../../api/reportsTypes';
import { useAppSelector } from '../../app/hooks';
import { formatPrice } from '../../utils/format';
import { colors } from '../../theme/theme';

/**
 * Возвращает сегодня и тот же день минус 30 дней в формате YYYY-MM-DD.
 */
function defaultPeriod(): { from: string; to: string } {
  const today = new Date();
  const month = today.getMonth() + 1;
  const day = today.getDate();
  const yyyymmdd = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
  const monthAgo = new Date(today.getFullYear(), today.getMonth() - 1, today.getDate());
  void month;
  void day;
  return { from: yyyymmdd(monthAgo), to: yyyymmdd(today) };
}

export default function AdminReportsPage() {
  const user = useAppSelector((s) => s.auth.user);
  const isOwner = user?.role === 'owner';

  const initial = defaultPeriod();
  const [dateFrom, setDateFrom] = useState(initial.from);
  const [dateTo, setDateTo] = useState(initial.to);

  const [tab, setTab] = useState<'revenue' | 'top' | 'usage'>('revenue');

  const [revenue, setRevenue] = useState<RevenueSummary | null>(null);
  const [topSets, setTopSets] = useState<TopSetEntry[]>([]);
  const [usage, setUsage] = useState<ComponentUsageEntry[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [snackbar, setSnackbar] = useState<{
    message: string;
    severity: 'success' | 'error';
  } | null>(null);

  // Загрузка отчётов при смене периода (только если OWNER)
  useEffect(() => {
    if (!isOwner) return;
    if (!dateFrom || !dateTo) return;
    setLoading(true);
    setError(null);
    Promise.all([
      reportsApi.revenue(dateFrom, dateTo),
      reportsApi.topSets(dateFrom, dateTo, 10),
      reportsApi.componentUsage(dateFrom, dateTo),
    ])
      .then(([r, t, u]) => {
        setRevenue(r);
        setTopSets(t);
        setUsage(u);
      })
      .catch((err: any) => {
        setError(
          err?.response?.data?.detail || 'Не удалось загрузить отчёты за этот период'
        );
      })
      .finally(() => setLoading(false));
  }, [dateFrom, dateTo, isOwner]);

  const handleExportComponents = async () => {
    try {
      await csvApi.exportComponents();
      setSnackbar({ message: 'Файл components.csv скачан', severity: 'success' });
    } catch {
      setSnackbar({ message: 'Не удалось скачать файл', severity: 'error' });
    }
  };

  const handleExportOrders = async () => {
    try {
      await csvApi.exportOrders();
      setSnackbar({ message: 'Файл orders.csv скачан', severity: 'success' });
    } catch {
      setSnackbar({ message: 'Не удалось скачать файл', severity: 'error' });
    }
  };

  // Если пользователь не OWNER — показываем CSV-функции, но не отчёты.
  // (admin тоже может выгружать CSV, только аналитика для owner)
  return (
    <Box>
      <Typography variant="h3" sx={{ mb: 1 }}>
        Отчёты и выгрузки
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        {isOwner
          ? 'Аналитика по магазину за выбранный период'
          : 'Аналитические отчёты доступны только владельцу. Вам доступна выгрузка CSV.'}
      </Typography>

      {isOwner && (
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
              <Typography variant="subtitle2" sx={{ minWidth: 120 }}>
                Период:
              </Typography>
              <TextField
                label="С"
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                size="small"
                InputLabelProps={{ shrink: true }}
              />
              <TextField
                label="По"
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                size="small"
                InputLabelProps={{ shrink: true }}
              />
              {loading && (
                <Typography variant="caption" color="text.secondary">
                  Загрузка...
                </Typography>
              )}
            </Stack>
          </CardContent>
        </Card>
      )}

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {isOwner && (
        <>
          <Tabs
            value={tab}
            onChange={(_, v) => setTab(v)}
            sx={{
              mb: 2,
              borderBottom: `1px solid ${colors.cream}`,
              '& .MuiTab-root': { textTransform: 'none', fontSize: '1rem' },
            }}
          >
            <Tab value="revenue" label="Выручка" />
            <Tab value="top" label="Топ наборов" />
            <Tab value="usage" label="Расход компонентов" />
          </Tabs>

          {tab === 'revenue' && revenue && <RevenueTab data={revenue} />}
          {tab === 'top' && <TopSetsTab data={topSets} />}
          {tab === 'usage' && <ComponentUsageTab data={usage} />}
        </>
      )}

      {/* CSV-выгрузки доступны admin/owner */}
      <Card sx={{ mt: 4 }}>
        <CardContent>
          <Typography variant="h5" sx={{ mb: 2 }}>
            Выгрузка в CSV
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Файлы открываются в Excel и LibreOffice Calc, кодировка UTF-8 с BOM,
            разделитель — точка с запятой.
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <Button
              variant="outlined"
              startIcon={<Download />}
              onClick={handleExportComponents}
            >
              Компоненты с остатками
            </Button>
            <Button
              variant="outlined"
              startIcon={<Download />}
              onClick={handleExportOrders}
            >
              Все заказы
            </Button>
          </Stack>
        </CardContent>
      </Card>

      <Snackbar
        open={Boolean(snackbar)}
        autoHideDuration={3000}
        onClose={() => setSnackbar(null)}
      >
        {snackbar ? (
          <Alert severity={snackbar.severity} onClose={() => setSnackbar(null)}>
            {snackbar.message}
          </Alert>
        ) : undefined}
      </Snackbar>
    </Box>
  );
}

// ====== Подкомпоненты вкладок ======

function RevenueTab({ data }: { data: RevenueSummary }) {
  return (
    <Grid container spacing={3}>
      <Grid item xs={12} sm={4}>
        <Card>
          <CardContent>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              Суммарная выручка
            </Typography>
            <Typography
              variant="h3"
              sx={{ fontFamily: 'Roboto', fontWeight: 500, color: colors.goldDark }}
            >
              {formatPrice(data.total_revenue)}
            </Typography>
          </CardContent>
        </Card>
      </Grid>
      <Grid item xs={12} sm={4}>
        <Card>
          <CardContent>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              Количество заказов
            </Typography>
            <Typography
              variant="h3"
              sx={{ fontFamily: 'Roboto', fontWeight: 500, color: colors.azureDark }}
            >
              {data.orders_count}
            </Typography>
          </CardContent>
        </Card>
      </Grid>
      <Grid item xs={12} sm={4}>
        <Card>
          <CardContent>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              Средний чек
            </Typography>
            <Typography
              variant="h3"
              sx={{ fontFamily: 'Roboto', fontWeight: 500, color: colors.azureDark }}
            >
              {formatPrice(data.average_check)}
            </Typography>
          </CardContent>
        </Card>
      </Grid>
      <Grid item xs={12}>
        <Alert severity="info" variant="outlined">
          Учитываются заказы за период с {data.date_from} по {data.date_to},
          исключая отменённые.
        </Alert>
      </Grid>
    </Grid>
  );
}

function TopSetsTab({ data }: { data: TopSetEntry[] }) {
  if (data.length === 0) {
    return (
      <Box sx={{ py: 6, textAlign: 'center', color: 'text.secondary' }}>
        За этот период продаж не было
      </Box>
    );
  }

  // Превратим выручку в число для recharts
  const chartData = data.map((d) => ({
    name:
      d.gift_set_name.length > 18
        ? d.gift_set_name.slice(0, 18) + '...'
        : d.gift_set_name,
    revenue: parseFloat(d.revenue),
    units: d.units_sold,
  }));

  return (
    <Stack spacing={3}>
      <Card>
        <CardContent>
          <Typography variant="h5" sx={{ mb: 3 }}>
            Выручка по наборам
          </Typography>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke={colors.cream} />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip
                formatter={(value: number) => formatPrice(value)}
                contentStyle={{
                  backgroundColor: colors.paper,
                  border: `1px solid ${colors.gold}`,
                }}
              />
              <Bar dataKey="revenue" fill={colors.azure} name="Выручка" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <TableContainer component={Paper} sx={{ border: `1px solid ${colors.cream}` }}>
        <Table>
          <TableHead>
            <TableRow sx={{ bgcolor: colors.azureLight }}>
              <TableCell>#</TableCell>
              <TableCell>Набор</TableCell>
              <TableCell align="center">Продано</TableCell>
              <TableCell align="right">Выручка</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {data.map((d, idx) => (
              <TableRow key={d.gift_set_id} hover>
                <TableCell>{idx + 1}</TableCell>
                <TableCell sx={{ fontWeight: 500 }}>{d.gift_set_name}</TableCell>
                <TableCell align="center">
                  <Chip label={d.units_sold} size="small" color="primary" />
                </TableCell>
                <TableCell align="right" sx={{ color: colors.goldDark, fontWeight: 500 }}>
                  {formatPrice(d.revenue)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Stack>
  );
}

function ComponentUsageTab({ data }: { data: ComponentUsageEntry[] }) {
  if (data.length === 0) {
    return (
      <Box sx={{ py: 6, textAlign: 'center', color: 'text.secondary' }}>
        За этот период списаний компонентов не было
      </Box>
    );
  }

  const chartData = data.slice(0, 10).map((d) => ({
    name: d.name.length > 18 ? d.name.slice(0, 18) + '...' : d.name,
    used: d.total_used,
  }));

  return (
    <Stack spacing={3}>
      <Card>
        <CardContent>
          <Typography variant="h5" sx={{ mb: 3 }}>
            Топ-10 наиболее расходуемых компонентов
          </Typography>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke={colors.cream} />
              <XAxis type="number" tick={{ fontSize: 12 }} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 12 }} width={140} />
              <Tooltip
                contentStyle={{
                  backgroundColor: colors.paper,
                  border: `1px solid ${colors.gold}`,
                }}
              />
              <Bar dataKey="used" fill={colors.gold} name="Списано" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <TableContainer component={Paper} sx={{ border: `1px solid ${colors.cream}` }}>
        <Table>
          <TableHead>
            <TableRow sx={{ bgcolor: colors.azureLight }}>
              <TableCell>SKU</TableCell>
              <TableCell>Название</TableCell>
              <TableCell>Ед.</TableCell>
              <TableCell align="right">Списано</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {data.map((d) => (
              <TableRow key={d.component_id} hover>
                <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.85em' }}>
                  {d.sku}
                </TableCell>
                <TableCell sx={{ fontWeight: 500 }}>{d.name}</TableCell>
                <TableCell>{d.unit}</TableCell>
                <TableCell align="right" sx={{ fontWeight: 500 }}>
                  {d.total_used}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Stack>
  );
}
