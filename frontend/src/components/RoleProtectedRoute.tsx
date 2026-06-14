/**
 * Защита маршрутов по роли.
 * Админские страницы доступны admin и owner.
 * Сборщик-страницы доступны warehouse, admin и owner (последние двое могут проверять).
 */
import { Navigate, useLocation } from 'react-router-dom';
import { Box, CircularProgress } from '@mui/material';
import { useAppSelector } from '../app/hooks';
import type { UserRole } from '../api/types';

interface Props {
  allowedRoles: UserRole[];
  children: React.ReactNode;
}

export default function RoleProtectedRoute({ allowedRoles, children }: Props) {
  const auth = useAppSelector((s) => s.auth);
  const location = useLocation();

  if (auth.status === 'idle' || auth.status === 'loading') {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (auth.status !== 'authenticated' || !auth.user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (!allowedRoles.includes(auth.user.role)) {
    // Авторизован, но не та роль — кидаем на главную
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
