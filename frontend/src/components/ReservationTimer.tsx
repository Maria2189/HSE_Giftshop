/**
 * Таймер обратного отсчёта брони.
 *
 * Каждую секунду пересчитывает оставшееся время на основе expires_at.
 * Когда время вышло — вызывает onExpire (родитель должен очистить бронь).
 * При остатке < 5 минут — мигает красным.
 */
import { useEffect, useState } from 'react';
import { Box, Typography } from '@mui/material';
import { AccessTime } from '@mui/icons-material';
import { colors } from '../theme/theme';

interface Props {
  expiresAt: string; // ISO datetime
  onExpire: () => void;
}

function pad(n: number) {
  return n.toString().padStart(2, '0');
}

export default function ReservationTimer({ expiresAt, onExpire }: Props) {
  const calc = () => {
    const left = Math.max(
      0,
      Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000)
    );
    return left;
  };

  const [secondsLeft, setSecondsLeft] = useState(calc);

  useEffect(() => {
    if (secondsLeft <= 0) {
      onExpire();
      return;
    }
    const id = setInterval(() => {
      const left = calc();
      setSecondsLeft(left);
      if (left <= 0) {
        clearInterval(id);
        onExpire();
      }
    }, 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expiresAt]);

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;
  const isUrgent = secondsLeft < 300; // меньше 5 минут

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        py: 1.5,
        px: 2,
        bgcolor: isUrgent ? '#FFF1F0' : colors.azureLight,
        border: `1px solid ${isUrgent ? '#D32F2F' : colors.azure}`,
        borderRadius: 1,
        animation: isUrgent ? 'pulse 1s infinite' : 'none',
        '@keyframes pulse': {
          '0%, 100%': { opacity: 1 },
          '50%': { opacity: 0.85 },
        },
      }}
    >
      <AccessTime sx={{ color: isUrgent ? '#D32F2F' : colors.azureDark }} />
      <Typography variant="body2" sx={{ color: isUrgent ? '#D32F2F' : colors.azureDark }}>
        Бронь действует:{' '}
        <strong>
          {pad(minutes)}:{pad(seconds)}
        </strong>
      </Typography>
    </Box>
  );
}
