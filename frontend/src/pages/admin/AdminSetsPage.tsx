import { useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Snackbar,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { Add, Edit, Delete } from '@mui/icons-material';
import { adminCategoriesApi, adminScenariosApi, adminSetsApi } from '../../api/adminApi';
import type { AdminCategory, AdminGiftSet, AdminScenario } from '../../api/adminTypes';
import ConfirmDialog from '../../components/admin/ConfirmDialog';
import { formatPrice } from '../../utils/format';
import { colors } from '../../theme/theme';

interface FormState {
  name: string;
  slug: string;
  category_id: number | '';
  scenario_id: number | '';
  price: string;
  description: string;
  is_published: boolean;
}

const EMPTY: FormState = {
  name: '',
  slug: '',
  category_id: '',
  scenario_id: '',
  price: '',
  description: '',
  is_published: false,
};

export default function AdminSetsPage() {
  const navigate = useNavigate();
  const [sets, setSets] = useState<AdminGiftSet[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [scenarios, setScenarios] = useState<AdminScenario[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState<FormState | null>(null);
  const [deleting, setDeleting] = useState<AdminGiftSet | null>(null);
  const [snackbar, setSnackbar] = useState<{ message: string; severity: 'success' | 'error' } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const refresh = () => {
    setLoading(true);
    Promise.all([
      adminSetsApi.list(),
      adminCategoriesApi.list(),
      adminScenariosApi.list(),
    ])
      .then(([s, c, sc]) => {
        setSets(s);
        setCategories(c);
        setScenarios(sc);
      })
      .finally(() => setLoading(false));
  };

  useEffect(refresh, []);

  const categoryName = (id: number) => categories.find((c) => c.id === id)?.name || '—';

  const handleCreate = async () => {
    if (!creating) return;
    setFormError(null);
    try {
      const created = await adminSetsApi.create({
        name: creating.name,
        slug: creating.slug,
        category_id: Number(creating.category_id),
        scenario_id: Number(creating.scenario_id),
        price: creating.price,
        description: creating.description || undefined,
        is_published: creating.is_published,
      });
      setSnackbar({ message: 'Набор создан. Сейчас перейдём к настройке состава.', severity: 'success' });
      setCreating(null);
      // Сразу ведём на страницу редактирования, где можно настроить BOM
      navigate(`/admin/sets/${created.id}`);
    } catch (err: any) {
      setFormError(err?.response?.data?.detail || 'Не удалось создать');
    }
  };

  const handleTogglePublish = async (set: AdminGiftSet) => {
    try {
      await adminSetsApi.update(set.id, { is_published: !set.is_published });
      setSnackbar({
        message: !set.is_published ? 'Набор опубликован' : 'Набор снят с публикации',
        severity: 'success',
      });
      refresh();
    } catch (err: any) {
      setSnackbar({
        message: err?.response?.data?.detail || 'Не удалось изменить статус',
        severity: 'error',
      });
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await adminSetsApi.delete(deleting.id);
      setSnackbar({ message: 'Набор удалён', severity: 'success' });
      setDeleting(null);
      refresh();
    } catch (err: any) {
      setSnackbar({
        message: err?.response?.data?.detail || 'Не удалось удалить',
        severity: 'error',
      });
      setDeleting(null);
    }
  };

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
        <Box>
          <Typography variant="h3">Подарочные наборы</Typography>
          <Typography color="text.secondary">Каталог наборов с составом и сценариями</Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => {
            setFormError(null);
            setCreating({ ...EMPTY });
          }}
        >
          Добавить
        </Button>
      </Stack>

      <TableContainer component={Paper} sx={{ border: `1px solid ${colors.cream}` }}>
        <Table>
          <TableHead>
            <TableRow sx={{ bgcolor: colors.azureLight }}>
              <TableCell>Название</TableCell>
              <TableCell>Категория</TableCell>
              <TableCell align="right">Цена</TableCell>
              <TableCell align="center">Компонентов</TableCell>
              <TableCell align="center">Опубликован</TableCell>
              <TableCell align="right" sx={{ width: 100 }}>Действия</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6}>Загрузка...</TableCell>
              </TableRow>
            ) : sets.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} sx={{ textAlign: 'center', py: 4 }}>
                  Нет наборов
                </TableCell>
              </TableRow>
            ) : (
              sets.map((s) => (
                <TableRow key={s.id} hover>
                  <TableCell sx={{ fontWeight: 500 }}>
                    <RouterLink to={`/admin/sets/${s.id}`} style={{ color: colors.azureDark, textDecoration: 'none' }}>
                      {s.name}
                    </RouterLink>
                  </TableCell>
                  <TableCell>{categoryName(s.category_id)}</TableCell>
                  <TableCell align="right">{formatPrice(s.price)}</TableCell>
                  <TableCell align="center">
                    <Chip label={s.components.length} size="small" />
                  </TableCell>
                  <TableCell align="center">
                    <Switch
                      checked={s.is_published}
                      onChange={() => handleTogglePublish(s)}
                      size="small"
                    />
                  </TableCell>
                  <TableCell align="right">
                    <IconButton onClick={() => navigate(`/admin/sets/${s.id}`)}>
                      <Edit fontSize="small" />
                    </IconButton>
                    <IconButton onClick={() => setDeleting(s)}>
                      <Delete fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={Boolean(creating)} onClose={() => setCreating(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Новый набор</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Название"
              value={creating?.name || ''}
              onChange={(e) => setCreating({ ...creating!, name: e.target.value })}
              required
              fullWidth
            />
            <TextField
              label="Slug (для URL)"
              value={creating?.slug || ''}
              onChange={(e) => setCreating({ ...creating!, slug: e.target.value })}
              required
              fullWidth
              helperText="Только латиница, цифры и дефисы"
            />
            <Stack direction="row" spacing={2}>
              <FormControl fullWidth required>
                <InputLabel>Категория</InputLabel>
                <Select
                  value={creating?.category_id ?? ''}
                  label="Категория"
                  onChange={(e) => setCreating({ ...creating!, category_id: Number(e.target.value) })}
                >
                  {categories.map((c) => (
                    <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>
                  ))}
                </Select>
              </FormControl>
              <FormControl fullWidth required>
                <InputLabel>Сценарий</InputLabel>
                <Select
                  value={creating?.scenario_id ?? ''}
                  label="Сценарий"
                  onChange={(e) => setCreating({ ...creating!, scenario_id: Number(e.target.value) })}
                >
                  {scenarios.map((sc) => (
                    <MenuItem key={sc.id} value={sc.id}>{sc.title}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Stack>
            <TextField
              label="Цена, ₽"
              type="number"
              value={creating?.price || ''}
              onChange={(e) => setCreating({ ...creating!, price: e.target.value })}
              required
              fullWidth
              inputProps={{ min: 0, step: '0.01' }}
            />
            <TextField
              label="Описание"
              value={creating?.description || ''}
              onChange={(e) => setCreating({ ...creating!, description: e.target.value })}
              multiline
              rows={3}
              fullWidth
            />
            <Alert severity="info">
              После создания вас перенаправит на страницу набора, где можно настроить состав (BOM).
            </Alert>
            {formError && <Alert severity="error">{formError}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreating(null)}>Отмена</Button>
          <Button variant="contained" onClick={handleCreate}>
            Создать и настроить состав
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Удалить набор?"
        message={`Будет удалён «${deleting?.name}». Если на набор есть заказы — удаление не пройдёт. В таком случае используйте снятие с публикации.`}
        confirmText="Удалить"
        danger
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />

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
