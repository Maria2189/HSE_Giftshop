import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, Container, Typography } from '@mui/material';

export default function NotFoundPage() {
  return (
    <Container maxWidth="sm">
      <Box sx={{ py: 8, textAlign: 'center' }}>
        <Typography variant="h1" sx={{ mb: 2 }}>
          404
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 4 }}>
          Страница не найдена
        </Typography>
        <Button component={RouterLink} to="/" variant="contained">
          На главную
        </Button>
      </Box>
    </Container>
  );
}
