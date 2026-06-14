/**
 * DecorativeMedallion — круглый декоративный элемент с цифрой/текстом.
 *
 * Используется в Hero на главной странице («III сценария»).
 * Состоит из:
 *   - внешнего круга-рамки
 *   - двух вращающихся колец (одно — полное, другое — половинное)
 *   - текста по центру: label сверху, большая цифра, разделитель, подпись
 *
 * Кольца вращаются с разной скоростью в разные стороны.
 */
import { Box } from '@mui/material';
import { colors, fonts } from '../../theme/theme';

interface Props {
  /** Маленькая надпись над цифрой */
  label?: string;
  /** Большой акцент (часто римская цифра) */
  number: string;
  /** Подпись под цифрой */
  caption?: string;
  /** Размер диаметра в px */
  size?: number;
}

export default function DecorativeMedallion({
  label = 'Атмосфера',
  number,
  caption = 'сценария',
  size = 280,
}: Props) {
  return (
    <Box
      sx={{
        width: size,
        height: size,
        borderRadius: '50%',
        border: '1px solid rgba(212, 175, 55, 0.3)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        animation: 'fade-in 1.5s ease forwards',
        animationDelay: '1.5s',
        opacity: 0,

        // Среднее кольцо (вращается медленно)
        '&::before': {
          content: '""',
          position: 'absolute',
          inset: '14px',
          borderRadius: '50%',
          border: `0.5px solid rgba(212, 175, 55, 0.5)`,
          animation: 'rotate 30s linear infinite',
        },
        // Внутреннее кольцо (быстрее, в обратную сторону)
        '&::after': {
          content: '""',
          position: 'absolute',
          inset: '28px',
          borderRadius: '50%',
          borderTop: `1px solid ${colors.gold}`,
          borderBottom: '1px solid transparent',
          borderLeft: '1px solid transparent',
          borderRight: '1px solid transparent',
          animation: 'rotate 12s linear infinite reverse',
        },
      }}
    >
      {label && (
        <Box
          sx={{
            fontFamily: fonts.mono,
            fontSize: '0.65rem',
            letterSpacing: '0.3em',
            color: colors.goldLight,
            textTransform: 'uppercase',
          }}
        >
          {label}
        </Box>
      )}

      <Box
        sx={{
          fontFamily: fonts.serif,
          fontWeight: 400,
          fontSize: `${size / 60}rem`,
          lineHeight: 1,
          letterSpacing: '0.05em',
          background: `linear-gradient(135deg, ${colors.gold} 0%, ${colors.goldShimmer} 50%, ${colors.gold} 100%)`,
          backgroundClip: 'text',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          marginY: '8px',
        }}
      >
        {number}
      </Box>

      <Box
        sx={{
          width: '30px',
          height: '1px',
          backgroundColor: colors.gold,
          opacity: 0.6,
          marginY: '12px',
        }}
      />

      {caption && (
        <Box
          sx={{
            fontFamily: fonts.display,
            fontStyle: 'italic',
            fontSize: '0.95rem',
            color: 'rgba(250, 247, 240, 0.7)',
          }}
        >
          {caption}
        </Box>
      )}
    </Box>
  );
}
