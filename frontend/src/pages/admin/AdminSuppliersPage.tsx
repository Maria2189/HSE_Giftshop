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
import { adminSuppliersApi } from '../../api/adminApi';
import type { AdminSupplier } from '../../api/adminTypes';
import ConfirmDialog from '../../components/admin/ConfirmDialog';
import { colors } from '../../theme/theme';

interface FormState {
  id: number | null;
  name: string;
  contact_email: string;
  contact_phone: string;
  notes: string;
}

const EMPTY: FormState = { id: null, name: '', contact_email: '', contact_phone: '', notes: '' };

export default function AdminSuppliersPage() {
  const [suppliers, setSuppliers] = useState<AdminSupplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<FormState | null>(null);
  const [deleting, setDeleting] = useState<AdminSupplier | null>(null);
  const [snackbar, setSnackbar] = useState<{ message: string; severity: 'success' | 'error' } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const refresh = () => {
    setLoading(true);
    adminSuppliersApi.list().then(setSuppliers).finally(() => setLoading(false));
  };

  useEffect(refresh, []);

  const openCreate = () => {
    setFormError(null);
    setEditing({ ...EMPTY });
  };

  const openEdit = (s: AdminSupplier) => {
    setFormError(null);
    setEditing({
      id: s.id,
      name: s.name,
      contact_email: s.contact_email || '',
      contact_phone: s.contact_phone || '',
      notes: s.notes || '',
    });
  };

  const handleSave = async () => {
    if (!editing) return;
    setFormError(null);
    try {
      const payload = {
        name: editing.name,
        contact_email: editing.contact_email || undefined,
        contact_phone: editing.contact_phone || undefined,
        notes: editing.notes || undefined,
      };
      if (editing.id == null) {
        await adminSuppliersApi.create(payload);
        setSnackbar({ message: 'Поставщик создан', severity: 'success' });
      } else {
        await adminSuppliersApi.update(editing.id, payload);
        setSnackbar({ message: 'Поставщик обновлён', severity: 'success' });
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
      await adminSuppliersApi.delete(deleting.id);
      setSnackbar({ message: 'Поставщик удалён', severity: 'success' });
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
          <Typography variant="h3">Поставщики</Typography>
          <Typography color="text.secondary">Контрагенты, у которых закупаются компоненты</Typography>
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
              <TableCell>Email</TableCell>
              <TableCell>Телефон</TableCell>
              <TableCell align="right" sx={{ width: 100 }}>Действия</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={4}>Загрузка...</TableCell>
              </TableRow>
            ) : suppliers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} sx={{ textAlign: 'center', py: 4 }}>
                  Нет поставщиков
                </TableCell>
              </TableRow>
            ) : (
              suppliers.map((s) => (
                <TableRow key={s.id} hover>
                  <TableCell sx={{ fontWeight: 500 }}>{s.name}</TableCell>
                  <TableCell sx={{ color: 'text.secondary' }}>{s.contact_email || '—'}</TableCell>
                  <TableCell sx={{ color: 'text.secondary' }}>{s.contact_phone || '—'}</TableCell>
                  <TableCell align="right">
                    <IconButton onClick={() => openEdit(s)}><Edit fontSize="small" /></IconButton>
                    <IconButton onClick={() => setDeleting(s)}><Delete fontSize="small" /></IconButton>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={Boolean(editing)} onClose={() => setEditing(null)} maxWidth="sm" fullWidth>
        <DialogTitle>{editing?.id == null ? 'Новый поставщик' : 'Изменить поставщика'}</DialogTitle>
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
              label="Email"
              type="email"
              value={editing?.contact_email || ''}
              onChange={(e) => setEditing({ ...editing!, contact_email: e.target.value })}
              fullWidth
            />
            <TextField
              label="Телефон"
              value={editing?.contact_phone || ''}
              onChange={(e) => setEditing({ ...editing!, contact_phone: e.target.value })}
              fullWidth
            />
            <TextField
              label="Заметки"
              value={editing?.notes || ''}
              onChange={(e) => setEditing({ ...editing!, notes: e.target.value })}
              multiline
              rows={3}
              fullWidth
            />
            {formError && <Alert severity="error">{formError}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditing(null)}>Отмена</Button>
          <Button variant="contained" onClick={handleSave}>Сохранить</Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Удалить поставщика?"
        message={`Будет удалён «${deleting?.name}». Если к нему привязаны компоненты — удаление не пройдёт.`}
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
