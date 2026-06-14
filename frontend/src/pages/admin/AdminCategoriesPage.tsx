import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Paper,
  Snackbar,
  Stack,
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
import { adminCategoriesApi } from '../../api/adminApi';
import type { AdminCategory } from '../../api/adminTypes';
import ConfirmDialog from '../../components/admin/ConfirmDialog';
import { colors } from '../../theme/theme';

interface FormState {
  id: number | null;
  name: string;
  slug: string;
  description: string;
}

const EMPTY: FormState = { id: null, name: '', slug: '', description: '' };

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<FormState | null>(null);
  const [deleting, setDeleting] = useState<AdminCategory | null>(null);
  const [snackbar, setSnackbar] = useState<{ message: string; severity: 'success' | 'error' } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const refresh = () => {
    setLoading(true);
    adminCategoriesApi
      .list()
      .then(setCategories)
      .finally(() => setLoading(false));
  };

  useEffect(refresh, []);

  const openCreate = () => {
    setFormError(null);
    setEditing({ ...EMPTY });
  };

  const openEdit = (cat: AdminCategory) => {
    setFormError(null);
    setEditing({
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      description: cat.description || '',
    });
  };

  const handleSave = async () => {
    if (!editing) return;
    setFormError(null);
    try {
      if (editing.id == null) {
        await adminCategoriesApi.create({
          name: editing.name,
          slug: editing.slug,
          description: editing.description || undefined,
        });
        setSnackbar({ message: 'Категория создана', severity: 'success' });
      } else {
        await adminCategoriesApi.update(editing.id, {
          name: editing.name,
          description: editing.description || undefined,
        });
        setSnackbar({ message: 'Категория обновлена', severity: 'success' });
      }
      setEditing(null);
      refresh();
    } catch (err: any) {
      setFormError(err?.response?.data?.detail || 'Не удалось сохранить');
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await adminCategoriesApi.delete(deleting.id);
      setSnackbar({ message: 'Категория удалена', severity: 'success' });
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
          <Typography variant="h3">Категории</Typography>
          <Typography color="text.secondary">Управление категориями наборов</Typography>
        </Box>
        <Button variant="contained" startIcon={<Add />} onClick={openCreate}>
          Добавить
        </Button>
      </Stack>

      <TableContainer component={Paper} sx={{ border: `1px solid ${colors.cream}` }}>
        <Table>
          <TableHead>
            <TableRow sx={{ bgcolor: colors.azureLight }}>
              <TableCell>Название</TableCell>
              <TableCell>Slug</TableCell>
              <TableCell>Описание</TableCell>
              <TableCell align="right" sx={{ width: 100 }}>Действия</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={4}>Загрузка...</TableCell>
              </TableRow>
            ) : categories.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} sx={{ textAlign: 'center', py: 4 }}>
                  Нет категорий
                </TableCell>
              </TableRow>
            ) : (
              categories.map((cat) => (
                <TableRow key={cat.id} hover>
                  <TableCell sx={{ fontWeight: 500 }}>{cat.name}</TableCell>
                  <TableCell>
                    <Typography component="code" variant="body2" sx={{ fontFamily: 'monospace' }}>
                      {cat.slug}
                    </Typography>
                  </TableCell>
                  <TableCell sx={{ color: 'text.secondary' }}>
                    {cat.description || '—'}
                  </TableCell>
                  <TableCell align="right">
                    <IconButton onClick={() => openEdit(cat)} aria-label="Изменить">
                      <Edit fontSize="small" />
                    </IconButton>
                    <IconButton onClick={() => setDeleting(cat)} aria-label="Удалить">
                      <Delete fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Диалог создания/редактирования */}
      <Dialog open={Boolean(editing)} onClose={() => setEditing(null)} maxWidth="sm" fullWidth>
        <DialogTitle>{editing?.id == null ? 'Новая категория' : 'Изменить категорию'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Название"
              value={editing?.name || ''}
              onChange={(e) => setEditing({ ...editing!, name: e.target.value })}
              required
              fullWidth
            />
            <TextField
              label="Slug (для URL)"
              value={editing?.slug || ''}
              onChange={(e) => setEditing({ ...editing!, slug: e.target.value })}
              required
              fullWidth
              disabled={editing?.id != null}
              helperText="Только латиница, цифры и дефисы. Меняется только при создании."
            />
            <TextField
              label="Описание"
              value={editing?.description || ''}
              onChange={(e) => setEditing({ ...editing!, description: e.target.value })}
              multiline
              rows={3}
              fullWidth
            />
            {formError && <Alert severity="error">{formError}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditing(null)}>Отмена</Button>
          <Button variant="contained" onClick={handleSave}>
            Сохранить
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Удалить категорию?"
        message={`Будет удалена категория «${deleting?.name}». Если на неё ссылаются наборы — удаление не пройдёт.`}
        confirmText="Удалить"
        danger
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />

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
