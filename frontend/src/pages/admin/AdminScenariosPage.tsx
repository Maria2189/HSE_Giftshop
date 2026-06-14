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
  Link,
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
import { Add, Edit, Delete, OpenInNew } from '@mui/icons-material';
import { adminScenariosApi } from '../../api/adminApi';
import type { AdminScenario } from '../../api/adminTypes';
import ConfirmDialog from '../../components/admin/ConfirmDialog';
import { colors } from '../../theme/theme';

interface FormState {
  id: number | null;
  title: string;
  external_url: string;
  description: string;
}

const EMPTY: FormState = { id: null, title: '', external_url: '', description: '' };

export default function AdminScenariosPage() {
  const [scenarios, setScenarios] = useState<AdminScenario[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<FormState | null>(null);
  const [deleting, setDeleting] = useState<AdminScenario | null>(null);
  const [snackbar, setSnackbar] = useState<{ message: string; severity: 'success' | 'error' } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const refresh = () => {
    setLoading(true);
    adminScenariosApi.list().then(setScenarios).finally(() => setLoading(false));
  };

  useEffect(refresh, []);

  const handleSave = async () => {
    if (!editing) return;
    setFormError(null);
    try {
      const payload = {
        title: editing.title,
        external_url: editing.external_url,
        description: editing.description || undefined,
      };
      if (editing.id == null) {
        await adminScenariosApi.create(payload);
        setSnackbar({ message: 'Сценарий создан', severity: 'success' });
      } else {
        await adminScenariosApi.update(editing.id, payload);
        setSnackbar({ message: 'Сценарий обновлён', severity: 'success' });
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
      await adminScenariosApi.delete(deleting.id);
      setSnackbar({ message: 'Сценарий удалён', severity: 'success' });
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
          <Typography variant="h3">Сценарии</Typography>
          <Typography color="text.secondary">
            Внешние цифровые сервисы (ссылки на онлайн-сценарии для наборов)
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => {
            setFormError(null);
            setEditing({ ...EMPTY });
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
              <TableCell>Внешняя ссылка</TableCell>
              <TableCell>Описание</TableCell>
              <TableCell align="right" sx={{ width: 100 }}>Действия</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={4}>Загрузка...</TableCell>
              </TableRow>
            ) : scenarios.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} sx={{ textAlign: 'center', py: 4 }}>
                  Нет сценариев
                </TableCell>
              </TableRow>
            ) : (
              scenarios.map((s) => (
                <TableRow key={s.id} hover>
                  <TableCell sx={{ fontWeight: 500 }}>{s.title}</TableCell>
                  <TableCell>
                    <Link href={s.external_url} target="_blank" rel="noopener" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
                      <OpenInNew fontSize="small" />
                      Открыть
                    </Link>
                  </TableCell>
                  <TableCell sx={{ color: 'text.secondary' }}>
                    {s.description ? (s.description.length > 80 ? s.description.slice(0, 80) + '...' : s.description) : '—'}
                  </TableCell>
                  <TableCell align="right">
                    <IconButton
                      onClick={() => {
                        setFormError(null);
                        setEditing({
                          id: s.id,
                          title: s.title,
                          external_url: s.external_url,
                          description: s.description || '',
                        });
                      }}
                    >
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

      <Dialog open={Boolean(editing)} onClose={() => setEditing(null)} maxWidth="sm" fullWidth>
        <DialogTitle>{editing?.id == null ? 'Новый сценарий' : 'Изменить сценарий'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Название"
              value={editing?.title || ''}
              onChange={(e) => setEditing({ ...editing!, title: e.target.value })}
              required
              fullWidth
            />
            <TextField
              label="URL внешнего сервиса"
              value={editing?.external_url || ''}
              onChange={(e) => setEditing({ ...editing!, external_url: e.target.value })}
              required
              fullWidth
              helperText="Например, https://example.com/scenarios/cinema"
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
          <Button variant="contained" onClick={handleSave}>Сохранить</Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Удалить сценарий?"
        message={`Будет удалён «${deleting?.title}». Если на него ссылаются наборы — удаление не пройдёт.`}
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
