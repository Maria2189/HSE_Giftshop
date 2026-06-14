import { Navigate, useLocation } from 'react-router-dom';
import { useAppSelector } from '../app/hooks';
import { Box, CircularProgress } from '@mui/material';

interface Props {
  children: React.ReactNode;
}

/**
 * Обёртка для защищённых страниц.
 * Если пользователь не залогинен — редирект на /login,
 * с сохранением URL, на который он хотел попасть (returnTo).
 */
export default function ProtectedRoute({ children }: Props) {
  const auth = useAppSelector((s) => s.auth);
  const location = useLocation();

  if (auth.status === 'idle' || auth.status === 'loading') {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (auth.status !== 'authenticated') {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return <>{children}</>;
}
