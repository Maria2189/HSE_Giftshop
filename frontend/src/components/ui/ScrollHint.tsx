/**
 * ScrollHint — индикатор «пролистайте» внизу Hero-секции.
 *
 * Текст в моноширинном + пульсирующая золотая вертикальная линия.
 */
import { Box } from '@mui/material';
import { colors, fonts } from '../../theme/theme';

interface Props {
  text?: string;
}

export default function ScrollHint({ text = 'Листайте' }: Props) {
  return (
    <Box
      sx={{
        position: 'absolute',
        bottom: '32px',
        left: '50%',
        transform: 'translateX(-50%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '12px',
        opacity: 0,
        animation: 'fade-in 1s ease forwards',
        animationDelay: '1.8s',
        zIndex: 2,
      }}
    >
      <Box
        sx={{
          fontFamily: fonts.mono,
          fontSize: '0.65rem',
          letterSpacing: '0.3em',
          color: 'rgba(250, 247, 240, 0.5)',
          textTransform: 'uppercase',
        }}
      >
        {text}
      </Box>
      <Box
        sx={{
          width: '1px',
          height: '40px',
          background: `linear-gradient(to bottom, ${colors.gold}, transparent)`,
          animation: 'scroll-pulse 2s ease-in-out infinite',
        }}
      />
    </Box>
  );
}
