import { useEffect, useState } from 'react';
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
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { Add, Edit, Delete, MoveDown, Upload, Download } from '@mui/icons-material';
import { adminComponentsApi, adminSuppliersApi } from '../../api/adminApi';
import { csvApi } from '../../api/reportsApi';
import type { AdminComponent, AdminSupplier, StockMovementType } from '../../api/adminTypes';
import type { ImportResult } from '../../api/reportsTypes';
import ConfirmDialog from '../../components/admin/ConfirmDialog';
import { formatPrice } from '../../utils/format';
import { colors } from '../../theme/theme';

interface FormState {
  id: number | null;
  sku: string;
  name: string;
  unit: string;
  unit_cost: string;
  supplier_id: number | '';
  description: string;
}

const EMPTY: FormState = { id: null, sku: '', name: '', unit: 'шт', unit_cost: '', supplier_id: '', description: '' };

interface MovementForm {
  component_id: number;
  component_name: string;
  movement_type: StockMovementType;
  quantity: string;
  note: string;
}

export default function AdminComponentsPage() {
  const [components, setComponents] = useState<AdminComponent[]>([]);
  const [suppliers, setSuppliers] = useState<AdminSupplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<FormState | null>(null);
  const [deleting, setDeleting] = useState<AdminComponent | null>(null);
  const [movement, setMovement] = useState<MovementForm | null>(null);
  const [snackbar, setSnackbar] = useState<{ message: string; severity: 'success' | 'error' } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [importing, setImporting] = useState(false);

  const refresh = () => {
    setLoading(true);
    Promise.all([adminComponentsApi.list(), adminSuppliersApi.list()])
      .then(([c, s]) => {
        setComponents(c);
        setSuppliers(s);
      })
      .finally(() => setLoading(false));
  };

  useEffect(refresh, []);

  const handleSave = async () => {
    if (!editing) return;
    setFormError(null);
    try {
      const payload: any = {
        sku: editing.sku,
        name: editing.name,
        unit: editing.unit,
        unit_cost: editing.unit_cost,
        supplier_id: editing.supplier_id === '' ? undefined : editing.supplier_id,
        description: editing.description || undefined,
      };
      if (editing.id == null) {
        await adminComponentsApi.create(payload);
        setSnackbar({ message: 'Компонент создан', severity: 'success' });
      } else {
        await adminComponentsApi.update(editing.id, payload);
        setSnackbar({ message: 'Компонент обновлён', severity: 'success' });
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
      await adminComponentsApi.delete(deleting.id);
      setSnackbar({ message: 'Компонент удалён', severity: 'success' });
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

  const handleMovement = async () => {
    if (!movement) return;
    try {
      const qty = parseInt(movement.quantity, 10);
      if (isNaN(qty)) throw new Error('Некорректное количество');
      // Для расхода (outgoing) количество отрицательное по контракту бэка
      const finalQty = movement.movement_type === 'outgoing' ? -Math.abs(qty) : qty;
      await adminComponentsApi.registerMovement({
        component_id: movement.component_id,
        movement_type: movement.movement_type,
        quantity: finalQty,
        note: movement.note || undefined,
      });
      setSnackbar({ message: 'Движение остатков зарегистрировано', severity: 'success' });
      setMovement(null);
      refresh();
    } catch (err: any) {
      setSnackbar({
        message: err?.response?.data?.detail || err?.message || 'Не удалось зарегистрировать',
        severity: 'error',
      });
    }
  };

  const handleExportCsv = async () => {
    try {
      await csvApi.exportComponents();
      setSnackbar({ message: 'Файл components.csv скачан', severity: 'success' });
    } catch {
      setSnackbar({ message: 'Не удалось скачать CSV', severity: 'error' });
    }
  };

  const handleImportCsv = async (file: File) => {
    setImporting(true);
    try {
      const result = await csvApi.importComponents(file);
      setImportResult(result);
      refresh();
    } catch (err: any) {
      setSnackbar({
        message: err?.response?.data?.detail || 'Не удалось импортировать CSV',
        severity: 'error',
      });
    } finally {
      setImporting(false);
    }
  };

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
        <Box>
          <Typography variant="h3">Компоненты</Typography>
          <Typography color="text.secondary">Складской учёт компонентов наборов</Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <Button
            variant="outlined"
            startIcon={<Download />}
            onClick={handleExportCsv}
          >
            Экспорт CSV
          </Button>
          <Button
            variant="outlined"
            component="label"
            startIcon={<Upload />}
            disabled={importing}
          >
            {importing ? 'Импорт...' : 'Импорт CSV'}
            <input
              type="file"
              accept=".csv"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleImportCsv(file);
                e.target.value = ''; // сброс, чтобы можно было повторить
              }}
            />
          </Button>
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
      </Stack>

      <TableContainer component={Paper} sx={{ border: `1px solid ${colors.cream}` }}>
        <Table>
          <TableHead>
            <TableRow sx={{ bgcolor: colors.azureLight }}>
              <TableCell>SKU</TableCell>
              <TableCell>Название</TableCell>
              <TableCell>Ед.</TableCell>
              <TableCell align="right">Цена</TableCell>
              <TableCell align="right">Остаток</TableCell>
              <TableCell align="right" sx={{ width: 140 }}>Действия</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6}>Загрузка...</TableCell>
              </TableRow>
            ) : components.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} sx={{ textAlign: 'center', py: 4 }}>
                  Нет компонентов
                </TableCell>
              </TableRow>
            ) : (
              components.map((c) => (
                <TableRow key={c.id} hover>
                  <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.85em' }}>{c.sku}</TableCell>
                  <TableCell sx={{ fontWeight: 500 }}>{c.name}</TableCell>
                  <TableCell>{c.unit}</TableCell>
                  <TableCell align="right">{formatPrice(c.unit_cost)}</TableCell>
                  <TableCell align="right">
                    <Chip
                      label={c.current_stock}
                      size="small"
                      color={c.current_stock < 5 ? 'error' : c.current_stock < 20 ? 'warning' : 'primary'}
                    />
                  </TableCell>
                  <TableCell align="right">
                    <IconButton
                      onClick={() =>
                        setMovement({
                          component_id: c.id,
                          component_name: c.name,
                          movement_type: 'incoming',
                          quantity: '',
                          note: '',
                        })
                      }
                      aria-label="Движение"
                      title="Зарегистрировать движение"
                    >
                      <MoveDown fontSize="small" />
                    </IconButton>
                    <IconButton
                      onClick={() => {
                        setFormError(null);
                        setEditing({
                          id: c.id,
                          sku: c.sku,
                          name: c.name,
                          unit: c.unit,
                          unit_cost: String(c.unit_cost),
                          supplier_id: c.supplier_id ?? '',
                          description: c.description || '',
                        });
                      }}
                    >
                      <Edit fontSize="small" />
                    </IconButton>
                    <IconButton onClick={() => setDeleting(c)}>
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
        <DialogTitle>{editing?.id == null ? 'Новый компонент' : 'Изменить компонент'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="SKU"
              value={editing?.sku || ''}
              onChange={(e) => setEditing({ ...editing!, sku: e.target.value })}
              required
              fullWidth
              disabled={editing?.id != null}
              helperText="Уникальный артикул. Меняется только при создании."
            />
            <TextField
              label="Название"
              value={editing?.name || ''}
              onChange={(e) => setEditing({ ...editing!, name: e.target.value })}
              required
              fullWidth
            />
            <Stack direction="row" spacing={2}>
              <TextField
                label="Единица измерения"
                value={editing?.unit || ''}
                onChange={(e) => setEditing({ ...editing!, unit: e.target.value })}
                fullWidth
              />
              <TextField
                label="Цена за единицу, ₽"
                type="number"
                value={editing?.unit_cost || ''}
                onChange={(e) => setEditing({ ...editing!, unit_cost: e.target.value })}
                required
                fullWidth
                inputProps={{ min: 0, step: '0.01' }}
              />
            </Stack>
            <FormControl fullWidth>
              <InputLabel>Поставщик</InputLabel>
              <Select
                value={editing?.supplier_id ?? ''}
                label="Поставщик"
                onChange={(e) =>
                  setEditing({ ...editing!, supplier_id: e.target.value === '' ? '' : Number(e.target.value) })
                }
              >
                <MenuItem value="">— Без поставщика —</MenuItem>
                {suppliers.map((s) => (
                  <MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>
                ))}
              </Select>
            </FormControl>
            <TextField
              label="Описание"
              value={editing?.description || ''}
              onChange={(e) => setEditing({ ...editing!, description: e.target.value })}
              multiline
              rows={2}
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

      {/* Диалог регистрации движения */}
      <Dialog open={Boolean(movement)} onClose={() => setMovement(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Движение остатков: {movement?.component_name}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <FormControl fullWidth>
              <InputLabel>Тип движения</InputLabel>
              <Select
                value={movement?.movement_type || 'incoming'}
                label="Тип движения"
                onChange={(e) =>
                  setMovement({ ...movement!, movement_type: e.target.value as StockMovementType })
                }
              >
                <MenuItem value="incoming">Приход (поставка)</MenuItem>
                <MenuItem value="outgoing">Расход (списание)</MenuItem>
                <MenuItem value="adjustment">Корректировка</MenuItem>
              </Select>
            </FormControl>
            <TextField
              label="Количество"
              type="number"
              value={movement?.quantity || ''}
              onChange={(e) => setMovement({ ...movement!, quantity: e.target.value })}
              required
              fullWidth
              helperText={
                movement?.movement_type === 'outgoing'
                  ? 'Введите положительное число — будет списано столько'
                  : movement?.movement_type === 'adjustment'
                  ? 'Положительное — добавить, отрицательное — убрать'
                  : 'Положительное число — приход на склад'
              }
            />
            <TextField
              label="Заметка"
              value={movement?.note || ''}
              onChange={(e) => setMovement({ ...movement!, note: e.target.value })}
              multiline
              rows={2}
              fullWidth
              placeholder="Например: «Поставка 30 апреля по накладной №42»"
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setMovement(null)}>Отмена</Button>
          <Button variant="contained" onClick={handleMovement}>Зарегистрировать</Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Удалить компонент?"
        message={`Будет удалён «${deleting?.name}». Если он входит в наборы — удаление не пройдёт.`}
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

      {/* Диалог результата импорта */}
      <Dialog open={Boolean(importResult)} onClose={() => setImportResult(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Результат импорта</DialogTitle>
        <DialogContent>
          {importResult && (
            <Stack spacing={2}>
              <Stack direction="row" spacing={2}>
                <Box sx={{ flex: 1, p: 2, bgcolor: colors.azureLight, borderRadius: 1 }}>
                  <Typography variant="caption" color="text.secondary">
                    Создано
                  </Typography>
                  <Typography variant="h4" sx={{ color: colors.azureDark }}>
                    {importResult.created}
                  </Typography>
                </Box>
                <Box sx={{ flex: 1, p: 2, bgcolor: colors.cream, borderRadius: 1 }}>
                  <Typography variant="caption" color="text.secondary">
                    Пропущено (дубликаты)
                  </Typography>
                  <Typography variant="h4" sx={{ color: colors.textMuted }}>
                    {importResult.skipped}
                  </Typography>
                </Box>
              </Stack>
              {importResult.errors.length > 0 ? (
                <Box>
                  <Typography variant="subtitle2" sx={{ mb: 1, color: 'error.main' }}>
                    Ошибки в строках ({importResult.errors.length}):
                  </Typography>
                  <Box
                    component="ul"
                    sx={{
                      m: 0,
                      pl: 2,
                      maxHeight: 200,
                      overflow: 'auto',
                      fontSize: '0.875rem',
                      color: 'text.secondary',
                    }}
                  >
                    {importResult.errors.map((err, idx) => (
                      <li key={idx}>{err}</li>
                    ))}
                  </Box>
                </Box>
              ) : (
                <Alert severity="success">Все строки обработаны без ошибок</Alert>
              )}
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setImportResult(null)} variant="contained">
            Закрыть
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
