/**
 * Корневой компонент с роутингом.
 *
 * Маршруты разделены на три группы:
 * 1. Публичные (Layout) — главная, каталог, авторизация
 * 2. Покупательские (ProtectedRoute) — корзина, оформление, мои заказы
 * 3. Админские (RoleProtectedRoute + AdminLayout) — /admin/*
 * 4. Сборщик (RoleProtectedRoute + AdminLayout) — /warehouse/*
 */
import { useEffect } from 'react';
import { Route, Routes } from 'react-router-dom';
import { useAppDispatch } from './app/hooks';
import { initAuth } from './features/auth/authSlice';
import { fetchCart } from './features/cart/cartSlice';
import Layout from './components/layout/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import RoleProtectedRoute from './components/RoleProtectedRoute';
import AdminLayout from './components/admin/AdminLayout';

// Покупательские страницы
import HomePage from './pages/HomePage';
import CatalogPage from './pages/CatalogPage';
import GiftSetDetailPage from './pages/GiftSetDetailPage';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import OrdersPage from './pages/OrdersPage';
import OrderDetailPage from './pages/OrderDetailPage';
import NotFoundPage from './pages/NotFoundPage';

// Админские страницы
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminOrdersPage from './pages/admin/AdminOrdersPage';
import AdminOrderDetailPage from './pages/admin/AdminOrderDetailPage';
import AdminCategoriesPage from './pages/admin/AdminCategoriesPage';
import AdminSuppliersPage from './pages/admin/AdminSuppliersPage';
import AdminComponentsPage from './pages/admin/AdminComponentsPage';
import AdminScenariosPage from './pages/admin/AdminScenariosPage';
import AdminSetsPage from './pages/admin/AdminSetsPage';
import AdminSetEditPage from './pages/admin/AdminSetEditPage';
import AdminReportsPage from './pages/admin/AdminReportsPage';

// Страницы сборщика
import WarehouseAssemblyPage from './pages/warehouse/WarehouseAssemblyPage';
import WarehousePackPage from './pages/warehouse/WarehousePackPage';

export default function App() {
  const dispatch = useAppDispatch();

  useEffect(() => {
    dispatch(initAuth()).then((res) => {
      if (initAuth.fulfilled.match(res) && res.payload) {
        dispatch(fetchCart());
      }
    });
  }, [dispatch]);

  return (
    <Routes>
      {/* === Покупательский Layout === */}
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/catalog" element={<CatalogPage />} />
        <Route path="/sets/:slug" element={<GiftSetDetailPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route
          path="/cart"
          element={<ProtectedRoute><CartPage /></ProtectedRoute>}
        />
        <Route
          path="/checkout"
          element={<ProtectedRoute><CheckoutPage /></ProtectedRoute>}
        />
        <Route
          path="/orders"
          element={<ProtectedRoute><OrdersPage /></ProtectedRoute>}
        />
        <Route
          path="/orders/:id"
          element={<ProtectedRoute><OrderDetailPage /></ProtectedRoute>}
        />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* === Админский Layout (для admin и owner) === */}
      <Route
        element={
          <RoleProtectedRoute allowedRoles={['admin', 'owner']}>
            <AdminLayout variant="admin" />
          </RoleProtectedRoute>
        }
      >
        <Route path="/admin" element={<AdminDashboardPage />} />
        <Route path="/admin/orders" element={<AdminOrdersPage />} />
        <Route path="/admin/orders/:id" element={<AdminOrderDetailPage />} />
        <Route path="/admin/categories" element={<AdminCategoriesPage />} />
        <Route path="/admin/suppliers" element={<AdminSuppliersPage />} />
        <Route path="/admin/components" element={<AdminComponentsPage />} />
        <Route path="/admin/scenarios" element={<AdminScenariosPage />} />
        <Route path="/admin/sets" element={<AdminSetsPage />} />
        <Route path="/admin/sets/:id" element={<AdminSetEditPage />} />
        <Route path="/admin/reports" element={<AdminReportsPage />} />
      </Route>

      {/* === Layout сборщика === */}
      <Route
        element={
          <RoleProtectedRoute allowedRoles={['warehouse', 'admin', 'owner']}>
            <AdminLayout variant="warehouse" />
          </RoleProtectedRoute>
        }
      >
        <Route path="/warehouse/assembly" element={<WarehouseAssemblyPage />} />
        <Route path="/warehouse/assembly/:id" element={<WarehousePackPage />} />
      </Route>
    </Routes>
  );
}
