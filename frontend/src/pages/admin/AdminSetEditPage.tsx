/**
 * Страница редактирования одного набора.
 * Слева — поля набора (название, цена, описание, категория, сценарий, статус).
 * Справа — управление составом (BOM): список компонентов с количеством,
 * кнопка «Добавить компонент», иконка корзины — удалить.
 *
 * BOM сохраняется отдельной кнопкой «Сохранить состав» — там бэк
 * полностью заменяет состав на присланный список.
 */
import { useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  FormControl,
  FormControlLabel,
  Grid,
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
import { ArrowBack, Add, Delete, Save } from '@mui/icons-material';
import {
  adminCategoriesApi,
  adminComponentsApi,
  adminScenariosApi,
  adminSetsApi,
} from '../../api/adminApi';
import type {
  AdminCategory,
  AdminComponent,
  AdminGiftSet,
  AdminScenario,
  BomEntry,
} from '../../api/adminTypes';
import { colors } from '../../theme/theme';

export default function AdminSetEditPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [set, setSet] = useState<AdminGiftSet | null>(null);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [scenarios, setScenarios] = useState<AdminScenario[]>([]);
  const [components, setComponents] = useState<AdminComponent[]>([]);
  const [loading, setLoading] = useState(true);

  // Локальные правки — отдельно от set, чтобы можно было сохранять одной кнопкой
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState<number | ''>('');
  const [scenarioId, setScenarioId] = useState<number | ''>('');
  const [isPublished, setIsPublished] = useState(false);
  const [bom, setBom] = useState<BomEntry[]>([]);
  const [newComponentId, setNewComponentId] = useState<number | ''>('');
  const [newComponentQty, setNewComponentQty] = useState('1');

  const [snackbar, setSnackbar] = useState<{ message: string; severity: 'success' | 'error' } | null>(null);
  const [savingDetails, setSavingDetails] = useState(false);
  const [savingBom, setSavingBom] = useState(false);

  useEffect(() => {
    if (!id) return;
    const setId = parseInt(id, 10);
    Promise.all([
      adminSetsApi.list().then((sets) => sets.find((s) => s.id === setId) || null),
      adminCategoriesApi.list(),
      adminScenariosApi.list(),
      adminComponentsApi.list(),
    ])
      .then(([s, c, sc, comp]) => {
        if (s) {
          setSet(s);
          setName(s.name);
          setPrice(String(s.price));
          setDescription(s.description || '');
          setCategoryId(s.category_id);
          setScenarioId(s.scenario_id);
          setIsPublished(s.is_published);
          setBom(s.components);
        }
        setCategories(c);
        setScenarios(sc);
        setComponents(comp);
      })
      .finally(() => setLoading(false));
  }, [id]);

  const componentName = (cid: number) => components.find((c) => c.id === cid)?.name || `id=${cid}`;
  const componentUnit = (cid: number) => components.find((c) => c.id === cid)?.unit || '';

  const handleSaveDetails = async () => {
    if (!set) return;
    setSavingDetails(true);
    try {
      await adminSetsApi.update(set.id, {
        name,
        price,
        description: description || undefined,
        category_id: categoryId === '' ? undefined : Number(categoryId),
        scenario_id: scenarioId === '' ? undefined : Number(scenarioId),
        is_published: isPublished,
      });
      setSnackbar({ message: 'Изменения сохранены', severity: 'success' });
    } catch (err: any) {
      setSnackbar({
        message: err?.response?.data?.detail || 'Не удалось сохранить',
        severity: 'error',
      });
    } finally {
      setSavingDetails(false);
    }
  };

  const handleAddBomEntry = () => {
    if (newComponentId === '') return;
    const qty = parseInt(newComponentQty, 10);
    if (isNaN(qty) || qty <= 0) {
      setSnackbar({ message: 'Количество должно быть положительным', severity: 'error' });
      return;
    }
    if (bom.some((e) => e.component_id === newComponentId)) {
      setSnackbar({ message: 'Этот компонент уже в составе', severity: 'error' });
      return;
    }
    setBom([...bom, { component_id: Number(newComponentId), quantity: qty }]);
    setNewComponentId('');
    setNewComponentQty('1');
  };

  const handleBomQtyChange = (cid: number, value: string) => {
    const qty = parseInt(value, 10);
    if (isNaN(qty)) return;
    setBom(bom.map((e) => (e.component_id === cid ? { ...e, quantity: qty } : e)));
  };

  const handleBomRemove = (cid: number) => {
    setBom(bom.filter((e) => e.component_id !== cid));
  };

  const handleSaveBom = async () => {
    if (!set) return;
    if (bom.some((e) => e.quantity <= 0)) {
      setSnackbar({ message: 'Количества должны быть положительными', severity: 'error' });
      return;
    }
    setSavingBom(true);
    try {
      await adminSetsApi.updateBom(set.id, bom);
      setSnackbar({ message: 'Состав набора обновлён', severity: 'success' });
    } catch (err: any) {
      setSnackbar({
        message: err?.response?.data?.detail || 'Не удалось сохранить состав',
        severity: 'error',
      });
    } finally {
      setSavingBom(false);
    }
  };

  if (loading) {
    return <Typography>Загрузка...</Typography>;
  }
  if (!set) {
    return (
      <Box>
        <Typography variant="h4">Набор не найден</Typography>
        <Button component={RouterLink} to="/admin/sets" sx={{ mt: 2 }}>
          К списку наборов
        </Button>
      </Box>
    );
  }

  // Доступные для добавления компоненты — те, что ещё не в bom
  const availableComponents = components.filter(
    (c) => !bom.some((e) => e.component_id === c.id)
  );

  return (
    <Box>
      <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 3 }}>
        <IconButton onClick={() => navigate('/admin/sets')}>
          <ArrowBack />
        </IconButton>
        <Box>
          <Typography variant="h3">{set.name}</Typography>
          <Typography color="text.secondary">slug: {set.slug}</Typography>
        </Box>
      </Stack>

      <Grid container spacing={3}>
        {/* Левая колонка — поля набора */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h5" sx={{ mb: 2 }}>
                Параметры набора
              </Typography>
              <Stack spacing={2}>
                <TextField
                  label="Название"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  fullWidth
                  required
                />
                <TextField
                  label="Цена, ₽"
                  type="number"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  fullWidth
                  inputProps={{ min: 0, step: '0.01' }}
                />
                <FormControl fullWidth>
                  <InputLabel>Категория</InputLabel>
                  <Select
                    value={categoryId}
                    label="Категория"
                    onChange={(e) => setCategoryId(Number(e.target.value))}
                  >
                    {categories.map((c) => (
                      <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <FormControl fullWidth>
                  <InputLabel>Сценарий</InputLabel>
                  <Select
                    value={scenarioId}
                    label="Сценарий"
                    onChange={(e) => setScenarioId(Number(e.target.value))}
                  >
                    {scenarios.map((sc) => (
                      <MenuItem key={sc.id} value={sc.id}>{sc.title}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <TextField
                  label="Описание"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  multiline
                  rows={4}
                  fullWidth
                />
                <FormControlLabel
                  control={
                    <Switch
                      checked={isPublished}
                      onChange={(e) => setIsPublished(e.target.checked)}
                    />
                  }
                  label={isPublished ? 'Опубликован (виден покупателям)' : 'Черновик (скрыт)'}
                />
                <Button
                  variant="contained"
                  startIcon={<Save />}
                  onClick={handleSaveDetails}
                  disabled={savingDetails}
                >
                  {savingDetails ? 'Сохранение...' : 'Сохранить параметры'}
                </Button>
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        {/* Правая колонка — состав (BOM) */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h5" sx={{ mb: 2 }}>
                Состав набора
              </Typography>

              <TableContainer component={Paper} variant="outlined" sx={{ mb: 2 }}>
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ bgcolor: colors.azureLight }}>
                      <TableCell>Компонент</TableCell>
                      <TableCell align="center" sx={{ width: 110 }}>Кол-во</TableCell>
                      <TableCell align="right" sx={{ width: 50 }}></TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {bom.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={3} sx={{ textAlign: 'center', py: 3, color: 'text.secondary' }}>
                          Состав пуст. Добавьте компоненты ниже.
                        </TableCell>
                      </TableRow>
                    ) : (
                      bom.map((entry) => (
                        <TableRow key={entry.component_id}>
                          <TableCell>{componentName(entry.component_id)}</TableCell>
                          <TableCell align="center">
                            <Stack direction="row" spacing={0.5} alignItems="center" justifyContent="center">
                              <TextField
                                type="number"
                                size="small"
                                value={entry.quantity}
                                onChange={(e) => handleBomQtyChange(entry.component_id, e.target.value)}
                                inputProps={{ min: 1, style: { width: 50, textAlign: 'center' } }}
                              />
                              <Typography variant="caption" color="text.secondary">
                                {componentUnit(entry.component_id)}
                              </Typography>
                            </Stack>
                          </TableCell>
                          <TableCell align="right">
                            <IconButton size="small" onClick={() => handleBomRemove(entry.component_id)}>
                              <Delete fontSize="small" />
                            </IconButton>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </TableContainer>

              {/* Форма добавления нового компонента */}
              <Box sx={{ p: 2, bgcolor: colors.cream, borderRadius: 1, mb: 2 }}>
                <Typography variant="subtitle2" sx={{ mb: 1.5 }}>
                  Добавить компонент
                </Typography>
                <Stack direction="row" spacing={1} alignItems="flex-end">
                  <FormControl size="small" sx={{ flexGrow: 1 }}>
                    <InputLabel>Компонент</InputLabel>
                    <Select
                      value={newComponentId}
                      label="Компонент"
                      onChange={(e) => setNewComponentId(Number(e.target.value))}
                    >
                      {availableComponents.length === 0 ? (
                        <MenuItem value="" disabled>Все компоненты уже добавлены</MenuItem>
                      ) : (
                        availableComponents.map((c) => (
                          <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>
                        ))
                      )}
                    </Select>
                  </FormControl>
                  <TextField
                    label="Кол-во"
                    type="number"
                    size="small"
                    value={newComponentQty}
                    onChange={(e) => setNewComponentQty(e.target.value)}
                    inputProps={{ min: 1, style: { width: 60 } }}
                    sx={{ width: 100 }}
                  />
                  <IconButton
                    color="primary"
                    onClick={handleAddBomEntry}
                    disabled={newComponentId === ''}
                    sx={{ mb: 0.5 }}
                  >
                    <Add />
                  </IconButton>
                </Stack>
              </Box>

              <Button
                variant="contained"
                startIcon={<Save />}
                onClick={handleSaveBom}
                disabled={savingBom}
                fullWidth
              >
                {savingBom ? 'Сохранение...' : 'Сохранить состав'}
              </Button>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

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
